// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// Test-only stand-ins. Never used by the app.
contract MockRegistry {
    mapping(bytes32 => uint256) public getAgentId;
    mapping(uint256 => address) public ownerOf;
    mapping(uint256 => bool) public isProofFresh;
    uint256 private n;

    function set(address agent, address owner) external {
        bytes32 k = bytes32(uint256(uint160(agent)));
        getAgentId[k] = ++n;
        ownerOf[n] = owner;
        isProofFresh[n] = true;
    }

    function expire(address agent) external {
        isProofFresh[getAgentId[bytes32(uint256(uint160(agent)))]] = false;
    }

    function isVerifiedAgent(bytes32 k) external view returns (bool) {
        return getAgentId[k] != 0;
    }
}

contract MockToken {
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    function mint(address to, uint256 v) external { balanceOf[to] += v; }

    function approve(address s, uint256 v) external returns (bool) { allowance[msg.sender][s] = v; return true; }

    function transferFrom(address f, address t, uint256 v) external returns (bool) {
        allowance[f][msg.sender] -= v;
        balanceOf[f] -= v;
        balanceOf[t] += v;
        return true;
    }
}
