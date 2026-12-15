// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721URIStorage} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

/// @notice Draft contract for review. Do not deploy until the metadata architecture is finalized.
contract WishUpon37 is ERC721URIStorage, EIP712 {
    uint256 public constant MAX_SUPPLY = 3700;
    bytes32 private constant MINT_TYPEHASH = keccak256("Mint(address recipient,uint256 tokenId,bytes32 uriHash,uint256 deadline)");
    address public immutable voucherSigner;
    uint256 public totalMinted;
    mapping(address => bool) public hasMinted;

    error InvalidSigner();
    error InvalidTokenId();
    error SoldOut();
    error AlreadyMinted();
    error TokenAlreadyMinted();
    error ExpiredVoucher();
    error InvalidVoucher();
    error InvalidURI();

    constructor(address signer) ERC721("Wish Upon 37", "WISH37") EIP712("Wish Upon 37", "1") {
        if (signer == address(0)) revert InvalidSigner();
        voucherSigner = signer;
    }

    function mint(uint256 tokenId, string calldata metadataURI, uint256 deadline, bytes calldata signature) external {
        if (totalMinted >= MAX_SUPPLY) revert SoldOut();
        if (hasMinted[msg.sender]) revert AlreadyMinted();
        if (tokenId == 0 || tokenId > MAX_SUPPLY) revert InvalidTokenId();
        if (_ownerOf(tokenId) != address(0)) revert TokenAlreadyMinted();
        if (block.timestamp > deadline) revert ExpiredVoucher();
        bytes memory uri = bytes(metadataURI);
        if (uri.length < 8 || uri[0] != 0x69 || uri[1] != 0x70 || uri[2] != 0x66 ||
            uri[3] != 0x73 || uri[4] != 0x3a || uri[5] != 0x2f || uri[6] != 0x2f) revert InvalidURI();
        bytes32 structHash = keccak256(abi.encode(MINT_TYPEHASH, msg.sender, tokenId, keccak256(uri), deadline));
        if (ECDSA.recover(_hashTypedDataV4(structHash), signature) != voucherSigner) revert InvalidVoucher();
        hasMinted[msg.sender] = true;
        totalMinted++;
        _safeMint(msg.sender, tokenId);
        _setTokenURI(tokenId, metadataURI);
    }
}
