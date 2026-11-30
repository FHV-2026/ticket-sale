// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title TicketSale
/// @notice Sells a fixed number of tickets at a fixed price, one ticket per address.
///         Tickets can be returned for a full refund while the sale is open.
///         The owner can withdraw the money only after ending the sale.

contract TicketSale {

    // 1. State: what the contract remembers on the blockchain
    address public immutable owner;      
    uint256 public immutable price;      // price of one ticket in wei
    uint256 public immutable maxTickets; 

    uint256 public ticketsSold;          
    bool public saleOpen = true;         
    mapping(address => bool) public hasTicket; // who holds a ticket

    // 2. Events: public log entries that the frontend can listen to
    event TicketBought(address indexed buyer, uint256 ticketsSold);
    event TicketReturned(address indexed buyer, uint256 ticketsSold);
    event SaleEnded(uint256 ticketsSold);
    event Withdrawn(address indexed owner, uint256 amount);

    // 3. Constructor: runs once at deployment
    constructor(uint256 _price, uint256 _maxTickets) {
        require(_price > 0, "Price must be above zero");
        require(_maxTickets > 0, "Need at least one seat");
        owner = msg.sender;
        price = _price;
        maxTickets = _maxTickets;
    }

    // 4. Modifier: reusable check "only the owner may do this"
    modifier onlyOwner() {
        require(msg.sender == owner, "Only the owner");
        _;
    }

    // 5. Buy a ticket
    function buyTicket() external payable {
        require(saleOpen, "Sale has ended");
        require(msg.value == price, "Send exactly the ticket price");
        require(ticketsSold < maxTickets, "Sold out");
        require(!hasTicket[msg.sender], "You already have a ticket");

        hasTicket[msg.sender] = true;
        ticketsSold++;
        emit TicketBought(msg.sender, ticketsSold);
    }

    // 6. Return a ticket and get the money back
    //    Order: check -> update state -> send money (protects against re-entrancy)
    function returnTicket() external {
        require(saleOpen, "Sale has ended");
        require(hasTicket[msg.sender], "You have no ticket");

        hasTicket[msg.sender] = false;
        ticketsSold--;
        emit TicketReturned(msg.sender, ticketsSold);

        (bool ok, ) = payable(msg.sender).call{value: price}("");
        require(ok, "Refund failed");
    }


    // 7. Owner ends the sale: no more buying or returning
    function endSale() external onlyOwner {
        require(saleOpen, "Sale already ended");
        saleOpen = false;
        emit SaleEnded(ticketsSold);
    }

    // 8. Owner withdraws the money, only after the sale has ended
    //    (otherwise refunds could fail because the money is gone)
    function withdraw() external onlyOwner {
        require(!saleOpen, "End the sale first");
        uint256 amount = address(this).balance;
        require(amount > 0, "Nothing to withdraw");

        (bool ok, ) = payable(owner).call{value: amount}("");
        require(ok, "Withdraw failed");
        emit Withdrawn(owner, amount);
    }

    // 9. Helper for the frontend: how many seats are still free?

    function seatsLeft() external view returns (uint256) {
        return maxTickets - ticketsSold;
    }
}
