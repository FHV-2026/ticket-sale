import { expect } from "chai";
import { network } from "hardhat";

// Start a fresh local blockchain for the tests (like in the course template).
const { ethers } = await network.create();

const PRICE = ethers.parseEther("0.001"); // price of one ticket
const SEATS = 2n;                          // only 2 seats, so "sold out" is easy to test

describe("TicketSale", function () {
  // Helper: deploy a new contract before each test, so every test starts clean.
  async function deploy() {
    const [owner, alice, bob, carol] = await ethers.getSigners();
    const sale = await ethers.deployContract("TicketSale", [PRICE, SEATS]);
    return { sale, owner, alice, bob, carol };
  }

  it("1. stores owner, price and number of seats at deployment", async function () {
    const { sale, owner } = await deploy();
    expect(await sale.owner()).to.equal(owner.address);
    expect(await sale.price()).to.equal(PRICE);
    expect(await sale.maxTickets()).to.equal(SEATS);
    expect(await sale.saleOpen()).to.equal(true);
  });

  it("2. sells a ticket for exactly the price and emits TicketBought", async function () {
    const { sale, alice } = await deploy();
    await expect(sale.connect(alice).buyTicket({ value: PRICE }))
      .to.emit(sale, "TicketBought")
      .withArgs(alice.address, 1n);
    expect(await sale.hasTicket(alice.address)).to.equal(true);
    expect(await sale.seatsLeft()).to.equal(1n);
  });

  it("3. rejects a wrong price", async function () {
    const { sale, alice } = await deploy();
    await expect(
      sale.connect(alice).buyTicket({ value: PRICE - 1n }),
    ).to.be.revertedWith("Send exactly the ticket price");
  });

  it("4. allows only one ticket per address", async function () {
    const { sale, alice } = await deploy();
    await sale.connect(alice).buyTicket({ value: PRICE });
    await expect(
      sale.connect(alice).buyTicket({ value: PRICE }),
    ).to.be.revertedWith("You already have a ticket");
  });

  it("5. stops selling when all seats are taken", async function () {
    const { sale, alice, bob, carol } = await deploy();
    await sale.connect(alice).buyTicket({ value: PRICE });
    await sale.connect(bob).buyTicket({ value: PRICE });
    await expect(
      sale.connect(carol).buyTicket({ value: PRICE }),
    ).to.be.revertedWith("Sold out");
  });

  it("6. refunds the price when a ticket is returned and frees the seat", async function () {
    const { sale, alice } = await deploy();
    await sale.connect(alice).buyTicket({ value: PRICE });
    await expect(sale.connect(alice).returnTicket()).to.changeEtherBalances(
      ethers,
      [alice, sale],
      [PRICE, -PRICE],
    );
    expect(await sale.hasTicket(alice.address)).to.equal(false);
    expect(await sale.seatsLeft()).to.equal(SEATS);
  });

  it("7. only the owner can end the sale", async function () {
    const { sale, alice } = await deploy();
    await expect(sale.connect(alice).endSale()).to.be.revertedWith("Only the owner");
    await expect(sale.endSale()).to.emit(sale, "SaleEnded").withArgs(0n);
  });

  it("8. the owner cannot withdraw while the sale is open", async function () {
    const { sale, alice } = await deploy();
    await sale.connect(alice).buyTicket({ value: PRICE });
    await expect(sale.withdraw()).to.be.revertedWith("End the sale first");
  });

  it("9. after the sale the owner withdraws all the money", async function () {
    const { sale, owner, alice, bob } = await deploy();
    await sale.connect(alice).buyTicket({ value: PRICE });
    await sale.connect(bob).buyTicket({ value: PRICE });
    await sale.endSale();
    await expect(sale.withdraw()).to.changeEtherBalances(
      ethers,
      [owner, sale],
      [2n * PRICE, -2n * PRICE],
    );
  });

  it("10. nobody can buy or return after the sale has ended", async function () {
    const { sale, alice, bob } = await deploy();
    await sale.connect(alice).buyTicket({ value: PRICE });
    await sale.endSale();
    await expect(
      sale.connect(bob).buyTicket({ value: PRICE }),
    ).to.be.revertedWith("Sale has ended");
    await expect(sale.connect(alice).returnTicket()).to.be.revertedWith("Sale has ended");
  });
});
