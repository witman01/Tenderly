// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

interface ISelfAgentRegistry {
    function getAgentId(bytes32 agentKey) external view returns (uint256);
    function isVerifiedAgent(bytes32 agentKey) external view returns (bool);
    function isProofFresh(uint256 agentId) external view returns (bool);
    function ownerOf(uint256 agentId) external view returns (address);
}

/// @title Tendly family allowances
/// @notice The parent's wallet stores who is paid, how much and how often. The
/// Altana session key held by the agent may only call `pay`, so it cannot choose
/// any of those. This contract never holds funds and has no owner.
contract TendlyAllowance {
    enum Frequency { Daily, Weekly, Monthly }

    struct Rule {
        address parent;
        uint64 nextDue;
        address child;
        uint64 expiry;
        address token;
        Frequency frequency;
        uint8 monthDay; // 1-28, monthly rules only
        bool active;
        address agent; // optional Self Agent ID (zero = none); if set, re-checked at every payment
        uint256 amount;
    }

    ISelfAgentRegistry public immutable registry;
    uint256 public ruleCount;
    mapping(uint256 => Rule) private _rules;

    event RuleCreated(uint256 indexed id, address indexed parent, address indexed child, address token, uint256 amount, Frequency frequency, uint64 firstDue, uint64 expiry, address agent);
    event AllowancePaid(uint256 indexed id, address indexed parent, address indexed child, address token, uint256 amount, uint64 nextDue);
    event RuleCancelled(uint256 indexed id, address indexed parent);

    error BadRule();
    error NotParent();
    error Inactive();
    error NotDue(uint64 nextDue);
    error Expired();
    error AgentNotVerified();
    error TransferFailed();

    constructor(ISelfAgentRegistry registry_) {
        registry = registry_;
    }

    function getRule(uint256 id) external view returns (Rule memory) {
        return _rules[id];
    }

    /// @param firstDue First payment time. Later payments keep the same time of day (UTC).
    /// @param agent Self Agent ID owned by the parent's wallet, or zero for a rule without a Self proof.
    function createRule(address child, address token, uint256 amount, Frequency frequency, uint64 firstDue, uint64 expiry, address agent)
        external
        returns (uint256 id)
    {
        if (
            child == address(0) || child == msg.sender || child == address(this) || amount == 0
                || token.code.length == 0 || firstDue < block.timestamp || expiry <= firstDue
        ) revert BadRule();
        if (agent != address(0)) _requireVerified(agent, msg.sender);

        uint8 monthDay;
        if (frequency == Frequency.Monthly) {
            (,, uint256 d) = _civil(firstDue / 1 days);
            if (d > 28) revert BadRule();
            monthDay = uint8(d);
        }

        id = ++ruleCount;
        _rules[id] = Rule(msg.sender, firstDue, child, expiry, token, frequency, monthDay, true, agent, amount);
        emit RuleCreated(id, msg.sender, child, token, amount, frequency, firstDue, expiry, agent);
    }

    /// @notice Pays one allowance. Callable only from the parent's wallet, which is
    /// where a session key executes. Missed periods are skipped, never paid in bulk.
    function pay(uint256 id) external {
        Rule storage r = _rules[id];
        if (msg.sender != r.parent) revert NotParent();
        if (!r.active) revert Inactive();
        if (block.timestamp >= r.expiry) revert Expired();
        if (block.timestamp < r.nextDue) revert NotDue(r.nextDue);
        if (r.agent != address(0)) _requireVerified(r.agent, msg.sender);

        uint64 next = _nextDue(r.nextDue, r.frequency, r.monthDay);
        r.nextDue = next;

        (bool ok, bytes memory ret) =
            r.token.call(abi.encodeWithSignature("transferFrom(address,address,uint256)", msg.sender, r.child, r.amount));
        if (!ok || (ret.length != 0 && !abi.decode(ret, (bool)))) revert TransferFailed();

        emit AllowancePaid(id, msg.sender, r.child, r.token, r.amount, next);
    }

    function cancelRule(uint256 id) external {
        Rule storage r = _rules[id];
        if (msg.sender != r.parent) revert NotParent();
        if (!r.active) revert Inactive();
        r.active = false;
        emit RuleCancelled(id, msg.sender);
    }

    /// @dev The agent needs a live proof-of-human whose NFT the parent's wallet owns.
    function _requireVerified(address agent, address parent) private view {
        bytes32 key = bytes32(uint256(uint160(agent)));
        if (!registry.isVerifiedAgent(key)) revert AgentNotVerified();
        uint256 agentId = registry.getAgentId(key);
        if (!registry.isProofFresh(agentId) || registry.ownerOf(agentId) != parent) revert AgentNotVerified();
    }

    /// @dev First scheduled time strictly after now.
    function _nextDue(uint64 due, Frequency f, uint8 monthDay) private view returns (uint64) {
        if (f != Frequency.Monthly) {
            uint64 step = f == Frequency.Daily ? 1 days : 7 days;
            return due + ((uint64(block.timestamp) - due) / step + 1) * step;
        }
        (uint256 y, uint256 m,) = _civil(block.timestamp / 1 days);
        uint256 time = due % 1 days;
        uint256 next = _days(y, m, monthDay) * 1 days + time;
        if (next <= block.timestamp) {
            (y, m) = m == 12 ? (y + 1, 1) : (y, m + 1);
            next = _days(y, m, monthDay) * 1 days + time;
        }
        return uint64(next);
    }

    /// @dev Days since 1970-01-01 to a Gregorian date, and back (Hinnant's algorithms).
    function _civil(uint256 z) private pure returns (uint256 y, uint256 m, uint256 d) {
        z += 719468;
        uint256 era = z / 146097;
        uint256 doe = z - era * 146097;
        uint256 yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
        uint256 doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
        uint256 mp = (5 * doy + 2) / 153;
        d = doy - (153 * mp + 2) / 5 + 1;
        m = mp < 10 ? mp + 3 : mp - 9;
        y = yoe + era * 400 + (m <= 2 ? 1 : 0);
    }

    function _days(uint256 y, uint256 m, uint256 d) private pure returns (uint256) {
        if (m <= 2) y -= 1;
        uint256 era = y / 400;
        uint256 yoe = y - era * 400;
        uint256 doy = (153 * (m > 2 ? m - 3 : m + 9) + 2) / 5 + d - 1;
        return era * 146097 + yoe * 365 + yoe / 4 - yoe / 100 + doy - 719468;
    }
}
