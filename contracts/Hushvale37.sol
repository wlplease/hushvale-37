// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ERC2981} from "@openzeppelin/contracts/token/common/ERC2981.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/// @dev Minimal ABI-compatible interface for the Chainlink VRF v2.5 coordinator.
interface IVRFV2PlusCoordinator {
    struct RandomWordsRequest {
        bytes32 keyHash;
        uint256 subId;
        uint16 requestConfirmations;
        uint32 callbackGasLimit;
        uint32 numWords;
        bytes extraArgs;
    }
    function requestRandomWords(RandomWordsRequest calldata request) external returns (uint256 requestId);
}

/// @notice Draft free claim contract. Users submit one Base transaction and pay its gas.
/// @dev Oracle fulfillment is paid by the collection's funded VRF subscription.
/// This contract is un-audited and must be tested on Base Sepolia before deployment.
contract Hushvale37 is ERC721, ERC2981, EIP712, Ownable2Step {
    using Strings for uint256;

    uint256 public constant MAX_SUPPLY = 3700;
    bytes32 public constant CLAIM_TYPEHASH = keccak256("MintAuthorization(address recipient,uint256 fid,uint256 nonce,uint256 deadline)");
    bytes4 private constant VRF_EXTRA_ARGS_V1_TAG = 0x92fd1338;

    IVRFV2PlusCoordinator public immutable vrfCoordinator;
    uint256 public immutable vrfSubscriptionId;
    bytes32 public immutable vrfKeyHash;
    uint16 public immutable requestConfirmations;
    uint32 public immutable callbackGasLimit;
    bytes32 public immutable manifestCommitment;
    bytes32 public immutable manifestMerkleRoot;
    string private _metadataBaseURI;
    address public verifier;
    bool public paused;
    uint256 public totalRequested;
    uint256 public totalMinted;

    mapping(uint256 => uint256) public fidNonce;
    mapping(uint256 => bool) public fidPending;
    mapping(uint256 => bool) public fidClaimed;
    mapping(uint256 => uint256) public pendingRequestForFid;
    mapping(address => bool) public walletPending;
    mapping(address => bool) public walletClaimed;
    mapping(uint256 => uint256) public fidToTokenId;
    mapping(uint256 => address) public fidToRecipient;
    mapping(uint256 => uint256) public recipeIndexForToken;

    struct PendingClaim { address recipient; uint256 fid; }
    mapping(uint256 => PendingClaim) public requestToClaim;
    // Sparse Fisher-Yates state for an unbiased draw without replacement from all committed recipes.
    mapping(uint256 => uint256) private _remainingRecipePlusOne;

    error InvalidAddress();
    error InvalidFID();
    error SoldOut();
    error AlreadyClaimed();
    error ExpiredClaim();
    error InvalidClaim();
    error InvalidConfiguration();
    error ContractPaused();
    error WrongCoordinator();
    error UnknownRequest();
    error InvalidRandomWords();

    event MintRequested(uint256 indexed requestId, uint256 indexed fid, address indexed recipient);
    event Minted(uint256 indexed tokenId, uint256 indexed fid, address indexed recipient, uint256 recipeIndex);
    event VerifierUpdated(address indexed previousVerifier, address indexed newVerifier);
    event PauseUpdated(bool paused);

    constructor(
        address initialOwner,
        address initialVerifier,
        address coordinator,
        uint256 subscriptionId,
        bytes32 keyHash,
        uint16 confirmations,
        uint32 callbackGas,
        bytes32 collectionCommitment,
        bytes32 collectionMerkleRoot,
        string memory metadataBaseURI
    ) ERC721("Hushvale 37", "HUSH37") EIP712("Hushvale 37", "1") Ownable(initialOwner) {
        if (initialOwner == address(0) || initialVerifier == address(0) || coordinator == address(0)) revert InvalidAddress();
        if (subscriptionId == 0 || keyHash == bytes32(0) || confirmations == 0 || callbackGas < 200_000) revert InvalidConfiguration();
        if (collectionCommitment == bytes32(0) || collectionMerkleRoot == bytes32(0) || bytes(metadataBaseURI).length == 0) revert InvalidConfiguration();
        if (bytes(metadataBaseURI)[bytes(metadataBaseURI).length - 1] != 0x2f) revert InvalidConfiguration();
        // ERC-2981 signals a 1% secondary-sale royalty to marketplaces that honor the standard.
        // The receiver is fixed to the initial owner and cannot be changed after deployment.
        _setDefaultRoyalty(initialOwner, 100);
        verifier = initialVerifier;
        vrfCoordinator = IVRFV2PlusCoordinator(coordinator);
        vrfSubscriptionId = subscriptionId;
        vrfKeyHash = keyHash;
        requestConfirmations = confirmations;
        callbackGasLimit = callbackGas;
        manifestCommitment = collectionCommitment;
        manifestMerkleRoot = collectionMerkleRoot;
        _metadataBaseURI = metadataBaseURI;
    }

    /// @notice Requests a free mint. The authenticated verifier can bind FID and wallet but cannot pick rarity.
    function requestMint(uint256 fid, address recipient, uint256 deadline, bytes calldata signature) external returns (uint256 requestId) {
        if (paused) revert ContractPaused();
        if (fid == 0) revert InvalidFID();
        if (recipient == address(0) || recipient != msg.sender) revert InvalidAddress();
        if (totalRequested >= MAX_SUPPLY) revert SoldOut();
        if (fidClaimed[fid] || fidPending[fid] || walletClaimed[recipient] || walletPending[recipient]) revert AlreadyClaimed();
        if (block.timestamp > deadline) revert ExpiredClaim();

        uint256 nonce = fidNonce[fid];
        bytes32 digest = _hashTypedDataV4(keccak256(abi.encode(CLAIM_TYPEHASH, recipient, fid, nonce, deadline)));
        if (ECDSA.recover(digest, signature) != verifier) revert InvalidClaim();
        fidNonce[fid] = nonce + 1;
        fidPending[fid] = true;
        walletPending[recipient] = true;
        totalRequested++;

        bytes memory extraArgs = abi.encodePacked(VRF_EXTRA_ARGS_V1_TAG, abi.encode(true));
        requestId = vrfCoordinator.requestRandomWords(IVRFV2PlusCoordinator.RandomWordsRequest({
            keyHash: vrfKeyHash,
            subId: vrfSubscriptionId,
            requestConfirmations: requestConfirmations,
            callbackGasLimit: callbackGasLimit,
            numWords: 1,
            extraArgs: extraArgs
        }));
        if (requestToClaim[requestId].recipient != address(0)) revert InvalidConfiguration();
        requestToClaim[requestId] = PendingClaim({recipient: recipient, fid: fid});
        pendingRequestForFid[fid] = requestId;
        emit MintRequested(requestId, fid, recipient);
    }

    /// @dev Called only by the immutable coordinator after it verifies the VRF proof.
    function rawFulfillRandomWords(uint256 requestId, uint256[] calldata randomWords) external {
        if (msg.sender != address(vrfCoordinator)) revert WrongCoordinator();
        if (randomWords.length == 0) revert InvalidRandomWords();
        PendingClaim memory pending = requestToClaim[requestId];
        if (pending.recipient == address(0)) revert UnknownRequest();
        delete requestToClaim[requestId];
        fidPending[pending.fid] = false;
        pendingRequestForFid[pending.fid] = 0;
        walletPending[pending.recipient] = false;
        fidClaimed[pending.fid] = true;
        walletClaimed[pending.recipient] = true;

        uint256 tokenId = ++totalMinted;
        uint256 remaining = MAX_SUPPLY - (tokenId - 1);
        uint256 position = randomWords[0] % remaining;
        uint256 selected = _remainingRecipePlusOne[position] == 0 ? position : _remainingRecipePlusOne[position] - 1;
        uint256 lastPosition = remaining - 1;
        uint256 lastValue = _remainingRecipePlusOne[lastPosition] == 0 ? lastPosition : _remainingRecipePlusOne[lastPosition] - 1;
        if (position != lastPosition) _remainingRecipePlusOne[position] = lastValue + 1;
        delete _remainingRecipePlusOne[lastPosition];

        fidToTokenId[pending.fid] = tokenId;
        fidToRecipient[pending.fid] = pending.recipient;
        recipeIndexForToken[tokenId] = selected;
        _mint(pending.recipient, tokenId);
        emit Minted(tokenId, pending.fid, pending.recipient, selected);
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        return string.concat(_metadataBaseURI, tokenId.toString());
    }

    function setPaused(bool value) external onlyOwner {
        paused = value;
        emit PauseUpdated(value);
    }

    function setVerifier(address nextVerifier) external onlyOwner {
        if (nextVerifier == address(0)) revert InvalidAddress();
        emit VerifierUpdated(verifier, nextVerifier);
        verifier = nextVerifier;
    }

    function supportsInterface(bytes4 interfaceId) public view override(ERC721, ERC2981) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
