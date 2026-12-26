import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

// Ví chạy lệnh deploy sẽ là admin (immutable) của hợp đồng.
export default buildModule("RideEscrowModule", (m) => {
  const rideEscrow = m.contract("RideEscrow");
  return { rideEscrow };
});
