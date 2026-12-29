import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { network } from "hardhat";
const { viem, networkHelpers } = await network.create();
const H = `0x${"00".repeat(32)}` as const;
async function setup(approve = true) {
  const [admin, p, d, o] = await viem.getWalletClients();
  const c = await viem.deployContract("RideEscrow");
  const as = (w: any) => ({ account: w.account });
  await c.write.registerDriver([2, H], as(d));
  if (approve) await c.write.reviewDriver([d.account.address, true], as(admin));
  const fare = await c.read.quote([2, 5000, 15]);
  const book = () => c.write.requestRide([2, H, 5000, 15], { ...as(p), value: fare });
  const to = async (n: number) => {
    await book();
    if (n >= 2) await c.write.acceptRide([1n], as(d));
    if (n >= 3) await c.write.markArrived([1n], as(d));
    if (n >= 4) await c.write.startRide([1n], as(p));
    if (n >= 5) await c.write.finishRide([1n], as(d));
  };
  const bal = (w: any) => c.read.balances([w.account.address]);
  return { c, admin, p, d, o, as, fare, book, to, bal };
}
const rv = (x: Promise<any>, m: string) => viem.assertions.revertWith(x, m);
describe("Report cases", () => {
  it("T01 fare", async () => { const s = await setup(); assert.equal(s.fare, 4500000000000000n); });
  it("T02 wrong value", async () => { const s = await setup(); await rv(s.c.write.requestRide([2, H, 5000, 15], { ...s.as(s.p), value: s.fare - 1n }), "Wrong fare amount"); });
  it("T03 second ride", async () => { const s = await setup(); await s.book(); await rv(s.book(), "You have an active ride"); });
  it("T04 unapproved", async () => { const s = await setup(false); await s.book(); await rv(s.c.write.acceptRide([1n], s.as(s.d)), "Driver not approved"); });
  it("T05 full trip and withdraw", async () => { const s = await setup(); await s.to(5); await s.c.write.release([1n], s.as(s.p)); assert.equal(await s.bal(s.d), s.fare); await s.c.write.withdraw(s.as(s.d)); assert.equal(await s.bal(s.d), 0n); });
  it("T06 early claim", async () => { const s = await setup(); await s.to(5); await rv(s.c.write.release([1n], s.as(s.d)), "Cannot claim yet"); });
  it("T07 timeout claim", async () => { const s = await setup(); await s.to(5); await networkHelpers.time.increase(3601); await s.c.write.release([1n], s.as(s.d)); assert.equal(await s.bal(s.d), s.fare); });
  it("T08 cancel before arrival", async () => { const s = await setup(); await s.to(2); await s.c.write.cancel([1n], s.as(s.p)); assert.equal(await s.bal(s.p), s.fare); });
  it("T09 passenger cancel after arrival", async () => { const s = await setup(); await s.to(3); await s.c.write.cancel([1n], s.as(s.p)); assert.equal(await s.bal(s.d), s.fare / 10n); assert.equal(await s.bal(s.p), s.fare * 9n / 10n); });
  it("T10 driver cancel", async () => { const s = await setup(); await s.to(3); await s.c.write.cancel([1n], s.as(s.d)); assert.equal(await s.bal(s.p), s.fare); });
  it("T11 cancel in progress", async () => { const s = await setup(); await s.to(4); await rv(s.c.write.cancel([1n], s.as(s.p)), "Cannot cancel"); });
  it("T12 dispute pay driver", async () => { const s = await setup(); await s.to(4); await s.c.write.dispute([1n], s.as(s.p)); await s.c.write.resolve([1n, true], s.as(s.admin)); assert.equal(await s.bal(s.d), s.fare); });
  it("T13 late dispute", async () => { const s = await setup(); await s.to(5); await networkHelpers.time.increase(3601); await rv(s.c.write.dispute([1n], s.as(s.p)), "Cannot dispute"); });
  it("T14 non-admin resolve", async () => { const s = await setup(); await s.to(4); await s.c.write.dispute([1n], s.as(s.p)); await rv(s.c.write.resolve([1n, true], s.as(s.o)), "Admin only"); });
  it("T15 rating once", async () => { const s = await setup(); await s.to(5); await s.c.write.release([1n], s.as(s.p)); await s.c.write.rate([1n, 5], s.as(s.p)); await rv(s.c.write.rate([1n, 5], s.as(s.p)), "Not allowed"); });
  it("T16 solvency invariant", async () => {
    const s = await setup(); const pc = await viem.getPublicClient();
    const check = async () => {
      const owed = (await s.c.read.escrowLocked()) + (await s.c.read.treasury()) + (await s.bal(s.p)) + (await s.bal(s.d)) + (await s.bal(s.o));
      assert.ok((await pc.getBalance({ address: s.c.address })) >= owed);
    };
    await s.admin.sendTransaction({ to: s.c.address, value: 10n ** 16n }); await check();
    await s.to(3); await check();
    await s.c.write.cancel([1n], s.as(s.p)); await check();
    await s.c.write.payReward([s.o.account.address, 10n ** 15n, "bonus"], s.as(s.admin)); await check();
    await s.c.write.withdraw(s.as(s.d)); await check();
    await s.c.write.withdrawTreasury([s.admin.account.address, 10n ** 15n], s.as(s.admin)); await check();
  });
});
