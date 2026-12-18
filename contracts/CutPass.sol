// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;
import {FHE, euint8, euint32, euint64, ebool, externalEuint32} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {ERC7984} from "@openzeppelin/confidential-contracts/token/ERC7984/ERC7984.sol";

/// One immutable ad order, funded once in transferable test-only credits.
/// The fixed reserve is public. The spending cap and quotes are encrypted.
/// No ownership claim is inferred from a signature or from owning a token.
contract CutPass is ERC7984, ZamaEthereumConfig {
    enum Phase { Draft, Collecting, Cleared, Refunded }
    struct Rate { euint64 shortRate; euint64 longRate; }
    uint64 public constant RESERVE = 2000;
    address public immutable brand;
    bytes32 public immutable terms;
    uint64 public immutable deadline;
    address[3] public creators;
    Phase public phase;
    uint8 public signedMask;
    uint64 public resolvedAt;
    Rate[3] private rates;
    euint64 private cap;
    euint8 public durationDays;
    euint64 public total;
    euint64 public refund;
    euint64[3] public paid;
    event Locked(bytes32 indexed termsHash);
    event Signed(uint8 indexed slot,bytes32 indexed termsHash);
    event Resolved(Phase phase,bytes32 indexed termsHash);
    error BadInput();
    error Closed();
    error Unauthorized();
    error MissingSignatures();

    constructor(address[3] memory team,bytes32 hash,uint64 expiry) ERC7984("CutPass Test Credits","cCUT","") {
        if(block.chainid!=31337 && block.chainid!=97) revert BadInput();
        if(hash==bytes32(0)||expiry<=block.timestamp)revert BadInput();
        for(uint8 i=0;i<3;i++){
            if(team[i]==address(0)||team[i]==msg.sender||team[i]==address(this)) revert BadInput();
            for(uint8 j=0;j<i;j++) if(team[i]==team[j])revert BadInput();
        }
        brand=msg.sender; creators=team; terms=hash; deadline=expiry;
        _mint(msg.sender,FHE.asEuint64(RESERVE));
    }
    function decimals() public pure override returns(uint8){return 0;}

    // Brand cannot move credits before reserve lock. No external transfer can
    // deposit into escrow and change the order's balance.
    function _update(address from,address to,euint64 amount) internal override returns(euint64) {
        if(from!=address(0) && from!=address(this) && (phase==Phase.Draft||to==address(this)))revert Closed();
        return super._update(from,to,amount);
    }
    function lock(bytes32 hash,externalEuint32 limit,bytes calldata proof) external {
        if(msg.sender!=brand||hash!=terms)revert Unauthorized();
        if(phase!=Phase.Draft||block.timestamp>=deadline)revert Closed();
        // Temporarily transition for the internal escrow transfer only.
        cap=FHE.min(FHE.asEuint64(FHE.fromExternal(limit,proof)),RESERVE);
        FHE.allowThis(cap);
        super._update(brand,address(this),FHE.asEuint64(RESERVE));
        phase=Phase.Collecting; emit Locked(hash);
    }
    function sign(uint8 slot,bytes32 hash,externalEuint32 shortFee,externalEuint32 longFee,bytes calldata proof) external {
        if(slot>=3||msg.sender!=creators[slot]||hash!=terms)revert Unauthorized();
        uint8 bit=uint8(1<<slot);
        if(phase!=Phase.Collecting||block.timestamp>=deadline||(signedMask&bit)!=0)revert Closed();
        // Widen before addition. A maximal sum of 3 * (2^32 - 1) fits in 64 bits.
        Rate storage r=rates[slot];
        r.shortRate=FHE.asEuint64(FHE.fromExternal(shortFee,proof));
        r.longRate=FHE.asEuint64(FHE.fromExternal(longFee,proof));
        FHE.allowThis(r.shortRate); FHE.allowThis(r.longRate);
        signedMask|=bit; emit Signed(slot,hash);
    }
    function settle() external {
        if(phase!=Phase.Collecting||block.timestamp>=deadline)revert Closed();
        if(signedMask!=7)revert MissingSignatures();
        phase=Phase.Cleared; resolvedAt=uint64(block.timestamp);
        euint64 s=FHE.add(FHE.add(rates[0].shortRate,rates[1].shortRate),rates[2].shortRate);
        euint64 l=FHE.add(FHE.add(rates[0].longRate,rates[1].longRate),rates[2].longRate);
        ebool useLong=FHE.le(l,cap);
        ebool useShort=FHE.le(s,cap);
        euint64 zero=FHE.asEuint64(0);
        durationDays=FHE.select(useLong,FHE.asEuint8(90),FHE.select(useShort,FHE.asEuint8(30),FHE.asEuint8(0)));
        FHE.allowThis(durationDays); FHE.allow(durationDays,brand);
        total=FHE.select(useLong,l,FHE.select(useShort,s,zero));
        FHE.allowThis(total); FHE.allow(total,brand);
        // Fixed transfer pattern even if neither tier clears. The sum is
        // bounded by the escrow, so no ERC-7984 transfer can partially fund it.
        for(uint8 i=0;i<3;i++){
            FHE.allow(durationDays,creators[i]);
            euint64 amount=FHE.select(useLong,rates[i].longRate,FHE.select(useShort,rates[i].shortRate,zero));
            paid[i]=_transfer(address(this),creators[i],amount);
        }
        refund=_transfer(address(this),brand,FHE.sub(FHE.asEuint64(RESERVE),total));
        emit Resolved(phase,terms);
    }
    function expire() external {
        if(phase!=Phase.Collecting||block.timestamp<deadline)revert Closed();
        phase=Phase.Refunded; resolvedAt=uint64(block.timestamp);
        refund=_transfer(address(this),brand,FHE.asEuint64(RESERVE));
        emit Resolved(phase,terms);
    }
    // Opt-in display of the license duration only (never a payment amount).
    function sharePass(address viewer) external {
        if(msg.sender!=brand||viewer==address(0))revert Unauthorized();
        if(phase!=Phase.Cleared)revert Closed();
        FHE.allow(durationDays,viewer);
    }
}
