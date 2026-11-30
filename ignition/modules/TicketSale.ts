import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { parseEther } from "ethers";

// Deployment recipe for TicketSale.
// Default: 30 seats at 0.001 ETH each. Both values can be changed with parameters.
export default buildModule("TicketSaleModule", (m) => {
  const price = m.getParameter("price", parseEther("0.001")); // price per ticket in wei
  const maxTickets = m.getParameter("maxTickets", 30n);        // number of seats

  const ticketSale = m.contract("TicketSale", [price, maxTickets]);

  return { ticketSale };
});
