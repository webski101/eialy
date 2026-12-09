// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title eialy guestbook
/// @notice A 1999-style guestbook on Base. Anyone can sign; entries are emitted as
///         events and kept in storage so the site can read the latest 50 with one call.
///         Built for poidh bounty #1585 (https://poidh.xyz/base/bounty/1585).
contract Guestbook {
    struct Entry {
        address signer;
        uint64 timestamp;
        string message;
    }

    uint256 public constant MAX_LENGTH = 280;

    Entry[] private entries;

    event Signed(address indexed signer, uint256 indexed id, string message, uint256 timestamp);

    error EmptyMessage();
    error MessageTooLong();

    /// @notice Sign the guestbook.
    function sign(string calldata message) external {
        uint256 len = bytes(message).length;
        if (len == 0) revert EmptyMessage();
        if (len > MAX_LENGTH) revert MessageTooLong();
        entries.push(Entry(msg.sender, uint64(block.timestamp), message));
        emit Signed(msg.sender, entries.length - 1, message, block.timestamp);
    }

    /// @notice Number of signatures so far (the on-chain hit counter).
    function count() external view returns (uint256) {
        return entries.length;
    }

    /// @notice The latest `n` entries, newest first.
    function recent(uint256 n) external view returns (Entry[] memory out) {
        uint256 total = entries.length;
        if (n > total) n = total;
        out = new Entry[](n);
        for (uint256 i = 0; i < n; i++) {
            out[i] = entries[total - 1 - i];
        }
    }
}
