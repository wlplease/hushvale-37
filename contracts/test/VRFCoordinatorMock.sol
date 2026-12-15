// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IVRFV2PlusCoordinator} from "../Hushvale37.sol";

interface IVRFConsumerMock {
    function rawFulfillRandomWords(uint256 requestId, uint256[] calldata randomWords) external;
}

/// @dev Local-only stand-in. It deliberately lets tests supply words and is never for deployment.
contract VRFCoordinatorMock is IVRFV2PlusCoordinator {
    uint256 public nextRequestId = 1;
    mapping(uint256 => address) public consumers;

    function requestRandomWords(RandomWordsRequest calldata) external returns (uint256 requestId) {
        requestId = nextRequestId++;
        consumers[requestId] = msg.sender;
    }

    function fulfill(uint256 requestId, uint256 randomWord) external {
        address consumer = consumers[requestId];
        require(consumer != address(0), "unknown request");
        delete consumers[requestId];
        uint256[] memory words = new uint256[](1);
        words[0] = randomWord;
        IVRFConsumerMock(consumer).rawFulfillRandomWords(requestId, words);
    }
}
