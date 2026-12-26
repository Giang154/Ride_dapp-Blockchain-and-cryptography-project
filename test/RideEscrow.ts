import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { network } from "hardhat";
import { parseEther } from "viem";

const { viem } = await network.create();
const H = `0x${"00".repeat(32)}` as const;
const CAR4 = 2;

async function setup() {
  const [admin, rider, driver, other] = await viem.getWalletClients();
  const c = await viem.deployContract("RideEscrow");
  const as = (w: typeof admin) => ({ account: w.account });
  await c.write.registerDriver([CAR4, H], as(driver));
  await c.write.reviewDriver([driver.account.address, true], as(admin));
  return { c, admin, rider, driver, other, as };
}

async function newRide(s: Awaited<ReturnType<typeof setup>>, meters = 5000, mins = 15) {
  const fare = await s.c.read.quote([CAR4, meters, mins]);
  await s.c.write.requestRide([CAR4, H, meters, mins], { ...s.as(s.rider), value: fare });
  return { fare, id: await s.c.read.rideCount() };
}

describe("RideEscrow – phần admin", () => {
  it("chỉ admin được duyệt tài xế, danh sách đọc được từ web", async () => {
    const { c, other, driver, as } = await setup();
    await viem.assertions.revertWith(c.write.reviewDriver([driver.account.address, false], as(other)), "Admin only");
    const [d] = await c.read.getDrivers([0n, 10n]);
    assert.equal(d.status, 2);
    assert.equal(d.wallet.toLowerCase(), driver.account.address.toLowerCase());
  });

  it("escrow theo dõi đúng và ghi số tiền trả tài xế", async () => {
    const s = await setup();
    const { fare, id } = await newRide(s);
    assert.equal(await s.c.read.escrowLocked(), fare);
    await s.c.write.acceptRide([id], s.as(s.driver));
    await s.c.write.markArrived([id], s.as(s.driver));
    await s.c.write.startRide([id], s.as(s.rider));
    await s.c.write.finishRide([id], s.as(s.driver));
    await s.c.write.release([id], s.as(s.rider));
    assert.equal(await s.c.read.escrowLocked(), 0n);
    const [r] = await s.c.read.getRides([id, 1n]);
    assert.equal(r.toDriver, fare);
  });

  it("tranh chấp: admin hoàn tiền cho khách và khiếu nại được đóng", async () => {
    const s = await setup();
    const { fare, id } = await newRide(s);
    await s.c.write.acceptRide([id], s.as(s.driver));
    await s.c.write.markArrived([id], s.as(s.driver));
    await s.c.write.dispute([id], s.as(s.rider));
    await s.c.write.fileComplaint([id, 2, "Sai cước"], s.as(s.rider));
    await viem.assertions.revertWith(s.c.write.fileComplaint([id, 2, "x"], s.as(s.other)), "Not your ride");
    await s.c.write.resolve([id, false], s.as(s.admin));
    assert.equal(await s.c.read.balances([s.rider.account.address]), fare);
    await s.c.write.closeComplaint([1n, "Đã hoàn tiền"], s.as(s.admin));
    const [cp] = await s.c.read.getComplaints([1n, 5n]);
    assert.equal(cp.status, 2);
  });

  it("khẩn cấp chỉ báo được khi chuyến đang diễn ra", async () => {
    const s = await setup();
    const { id } = await newRide(s);
    await viem.assertions.revertWith(s.c.write.raiseEmergency([id, 0, "Phố Huế"], s.as(s.rider)), "Ride not active");
    await s.c.write.acceptRide([id], s.as(s.driver));
    await s.c.write.raiseEmergency([id, 0, "21.01,105.84"], s.as(s.rider));
    await s.c.write.updateEmergency([1n, true, "Đã báo 115"], s.as(s.admin));
    const [e] = await s.c.read.getEmergencies([1n, 5n]);
    assert.equal(e.status, 2);
  });

  it("ngân quỹ: chỉ admin rút và không đụng được tiền escrow", async () => {
    const s = await setup();
    await newRide(s); // cước đang giữ
    await s.admin.sendTransaction({ to: s.c.address, value: parseEther("1") });
    assert.equal(await s.c.read.treasury(), parseEther("1"));
    await viem.assertions.revertWith(s.c.write.withdrawTreasury([s.other.account.address, 1n], s.as(s.other)), "Admin only");
    await viem.assertions.revertWith(s.c.write.withdrawTreasury([s.admin.account.address, parseEther("1") + 1n], s.as(s.admin)), "Exceeds treasury");
    await s.c.write.payReward([s.rider.account.address, parseEther("0.1"), "Khuyến mãi"], s.as(s.admin));
    await s.c.write.withdrawTreasury([s.admin.account.address, parseEther("0.5")], s.as(s.admin));
    assert.equal(await s.c.read.treasury(), parseEther("0.4"));
  });
});
