# Ticket Sale dApp

A small decentralised app on the Ethereum test network **Sepolia** that sells a fixed number of tickets at a fixed price – **one ticket per address**, with a **full refund** while the sale is open. 

| | |
|---|---|
| **Live frontend** | https://irsad03.github.io/Blockchain-Coding-Task/ |
| **Pitch video** | [Watch in the browser](https://irsad03.github.io/Blockchain-Coding-Task/TicketSale.mp4) · [file in the repo](docs/TicketSale.mp4) |
| **Contract on Etherscan** | [0x44c206CB955d726eBBD783131A924e0CEba84787](https://sepolia.etherscan.io/address/0x44c206CB955d726eBBD783131A924e0CEba84787) |
| **ABI** | [`abi/TicketSale.json`](abi/TicketSale.json) |

## Team

- Ali Kilci – GitHub: [@rykintaro](https://github.com/rykintaro)
- Irsad Celik – GitHub: [@Irsad03](https://github.com/Irsad03)

## The problem

Selling a limited number of seats – for a class party, a workshop or a small event – usually means a spreadsheet, cash and trust in one person: Who has paid? Did someone get two tickets? Will I get my money back if I cannot come?

## The solution

The contract replaces the organiser's list with public rules that nobody can change after deployment: the price and the number of seats are fixed, every address gets at most one ticket and a buyer can return the ticket and get the money back automatically while the sale is open. Everybody can check how many seats are left and who bought a ticket.

## Rules of the contract

| Rule | Enforced by |
|---|---|
| A ticket costs exactly the fixed price (0.001 SepoliaETH) | `require(msg.value == price)` in `buyTicket()` |
| There are at most 30 tickets | `require(ticketsSold < maxTickets)` |
| Each address can hold only one ticket | `mapping(address => bool) hasTicket` |
| While the sale is open, a ticket can be returned for a full refund | `returnTicket()` |
| Only the owner (the deployer) can end the sale and withdraw the money | modifier `onlyOwner` |
| The owner can withdraw only after the sale has ended | `require(!saleOpen)` in `withdraw()` |
| After the sale, nobody can buy or return | `require(saleOpen)` |

## Deployment on Sepolia

| | |
|---|---|
| Contract address | `0x44c206CB955d726eBBD783131A924e0CEba84787` |
| Network | Sepolia (chain ID 11155111) |
| Owner | `0x752b0e16F2333fc76Bf563B39bA4151b4B437FFF` |
| Price per ticket | 0.001 ETH |
| Number of seats | 30 |
| Deployment transaction | [`0x2f010774…9c37ae`](https://sepolia.etherscan.io/tx/0x2f010774d732f2d010f4f9844cda79e6065ccc4ab801c4a0d22276083f9c37ae) (block 12255773, 2 December 2026) |
| Previous deployment | [`0x08A148A6…0d702`](https://sepolia.etherscan.io/address/0x08A148A6A06187d6d03C146ecFd3EF9A11d0d702) – first version, shown in the pitch video; replaced by a fresh contract with all 30 seats free for the class |
| Compiler | Solidity 0.8.34, EVM target `paris` |

## How to use it

### In the browser (easiest)

1. Install [MetaMask](https://metamask.io), switch it to **Sepolia** and get some SepoliaETH from a faucet.
2. Open the [live frontend](https://irsad03.github.io/Blockchain-Coding-Task/).
3. Click **Connect MetaMask**.
4. Click **Buy ticket** and confirm the payment of 0.001 SepoliaETH in MetaMask. After about 12 seconds (one Sepolia block) the page shows *Your ticket: yes ✔* and the purchase appears under *Live activity*.
5. Changed your mind? Click **Return ticket (refund)** – you get the 0.001 SepoliaETH back (minus the gas fee of the transaction).

The owner account additionally sees an *Owner only* section with **End sale** and **Withdraw money**.

### With the Hardhat console

```bash
npx hardhat console --network sepolia
```

```js
const { ethers } = await network.connect();
const sale = await ethers.getContractAt("TicketSale", "0x44c206CB955d726eBBD783131A924e0CEba84787");
await sale.seatsLeft();                                              // free seats
const tx = await sale.buyTicket({ value: ethers.parseEther("0.001") });
await tx.wait();
await sale.hasTicket("0xYourAddress");                               // true
```

### Run the project yourself

```bash
git clone https://github.com/Irsad03/Blockchain-Coding-Task.git
cd Blockchain-Coding-Task
npm install
npx hardhat build                       # compile the contract
npx hardhat test                        # run the 10 tests
cp .env.example .env                    # then fill in PRIVATE_KEY and INFURA_API_KEY of a TEST account
npx hardhat ignition deploy ignition/modules/TicketSale.ts --network sepolia
npx serve docs                          # frontend on http://localhost:3000
```

To use the frontend with another deployment, open it with `?address=0xYourContract`.

### Start a new sale (redeploy)

`endSale()` is final – there is no function to reopen a sale. A new sale therefore means a new contract with a new address. The old contract stays on Sepolia unchanged.

1. Fill in `.env` with `PRIVATE_KEY` and `INFURA_API_KEY` of a **test** account that has some SepoliaETH. This account becomes the owner of the new contract.
2. Optional: change the price or the number of seats in `ignition/modules/TicketSale.ts` (default values of `price` and `maxTickets`).
3. Deploy a fresh contract. `--reset` makes Ignition forget the previous deployment in `ignition/deployments/chain-11155111/`. Confirm both questions with `y`:
   ```bash
   npx hardhat ignition deploy ignition/modules/TicketSale.ts --network sepolia --reset
   ```
4. Take the new address from the terminal output or from `ignition/deployments/chain-11155111/deployed_addresses.json`, and the block number of the deployment from Etherscan.
5. In `docs/index.html`, set `CONTRACT` to the new address and `HISTORY_FROM_BLOCK` to a block shortly before the deployment.
6. In this README, replace the old address (table at the top, *Deployment on Sepolia*, console example) and the deployment transaction.
7. Commit and push. GitHub Pages shows the new contract after one or two minutes.

To try a new contract without changing any file, open the frontend with `?address=0xNewContract`.

## Contract interface

| Function | Who | What it does |
|---|---|---|
| `buyTicket()` *payable* | anyone | buys one ticket for exactly `price` |
| `returnTicket()` | ticket holder | returns the ticket and refunds `price` |
| `endSale()` | owner | closes the sale for good |
| `withdraw()` | owner | sends the whole balance to the owner (only after `endSale`) |
| `seatsLeft()` | anyone (free) | number of free seats |
| `hasTicket(address)` | anyone (free) | whether an address holds a ticket |
| `owner()`, `price()`, `maxTickets()`, `ticketsSold()`, `saleOpen()` | anyone (free) | public state |

| Event | Emitted when |
|---|---|
| `TicketBought(address buyer, uint256 ticketsSold)` | a ticket is bought |
| `TicketReturned(address buyer, uint256 ticketsSold)` | a ticket is returned |
| `SaleEnded(uint256 ticketsSold)` | the owner ends the sale |
| `Withdrawn(address owner, uint256 amount)` | the owner withdraws the money |

## Design decisions

1. **Price and seats are `immutable`.** They are set once in the constructor and can never change, so the owner cannot raise the price after people have bought. It is also cheaper than normal storage.
2. **Withdraw only after the sale has ended.** If the owner could withdraw at any time, the contract could be empty when a buyer wants a refund. Separating `endSale()` and `withdraw()` guarantees that every refund can be paid while the sale is open.
3. **Checks – effects – interactions.** In `returnTicket()` the contract first checks the rules, then updates its state (`hasTicket = false`, `ticketsSold--`) and only then sends the money. A malicious contract therefore cannot call `returnTicket()` again during the transfer and get paid twice (re-entrancy).
4. **`call` with a checked result instead of `transfer`.** `transfer` forwards only 2300 gas and can fail for some receivers; `call` is the current recommendation. Because `call` does not revert on its own, we check the result with `require(ok, …)` so a failed payment undoes the whole transaction.
5. **Exact price.** `msg.value` must equal the price. Overpayments would otherwise be stuck in the contract.
6. **Events for everything that changes.** The frontend builds its live activity list from the events, and every action is visible on Etherscan under *Logs*.
7. **Rules live in the contract, not in the frontend.** The frontend greys out buttons only for convenience. Anybody could write another page or use the console, so every rule is checked again by the contract.
8. **No backend, no keys in the page.** The frontend is a static HTML page; MetaMask signs every transaction, and the page reads the blockchain through the wallet's connection.
9. **Kept deliberately simple.** No deadlines and no time logic: the owner ends the sale manually. This keeps the contract short, easy to test and easy to explain.

### Known limitations

- **One ticket per *address*, not per person.** Anybody can create several wallets and buy several tickets. An allow-list of addresses set by the owner would prevent this, but needs a registration step.
- **Trust in the owner after the sale.** Once the sale has ended, the owner can withdraw the money; the contract cannot check whether the event really takes place.
- Test network only, not audited.

## Tests

`npx hardhat test` runs 10 tests on a local Hardhat chain (2 seats, so "sold out" is easy to reach):

1. stores owner, price and number of seats at deployment
2. sells a ticket for exactly the price and emits `TicketBought`
3. rejects a wrong price
4. allows only one ticket per address
5. stops selling when all seats are taken
6. refunds the price when a ticket is returned and frees the seat
7. only the owner can end the sale
8. the owner cannot withdraw while the sale is open
9. after the sale the owner withdraws all the money
10. nobody can buy or return after the sale has ended

## Project structure

```
contracts/TicketSale.sol          the smart contract
test/TicketSale.ts                10 Mocha tests
ignition/modules/TicketSale.ts    deployment recipe (price 0.001 ETH, 30 seats)
ignition/deployments/             deployment record of the Sepolia contract
abi/TicketSale.json               ABI of the contract
docs/index.html                   frontend (served by GitHub Pages)
docs/ethers.umd.min.js            ethers.js v6 library used by the frontend
docs/ethers.LICENSE.md            MIT licence of ethers.js
docs/TicketSale.mp4               pitch video
hardhat.config.ts                 Hardhat configuration (Sepolia via Infura)
.env.example                      template for the two secrets – the real .env is never committed
```

## How we used AI tools

We used an AI assistant (Claude) during the project:

- **Ideas:** it suggested several simple project ideas; we chose the ticket sale because it solves a concrete problem and can be used by the whole class.
- **Coding:** It helped us out with coding, the setup in general to make everything work correctly and the deployment.

## License

MIT – see the SPDX header in `contracts/TicketSale.sol`.
