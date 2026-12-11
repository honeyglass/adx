// Package billing charges customers and keeps their invoices.
package billing

import (
	"context"
	"fmt"
	"log"
)

// Invoice is what a customer owes for one order.
type Invoice struct {
	ID       string
	Customer string
	Cents    int64
}

// Gateway charges a card.
type Gateway interface {
	Charge(ctx context.Context, customer string, cents int64) error
}

// Total sums the invoices of one customer.
func Total(invoices []Invoice, customer string) int64 {
	var total int64
	for _, invoice := range invoices {
		if invoice.Customer == customer {
			total += invoice.Cents
		}
	}
	return total
}

// Charge charges the invoice through the gateway.
func Charge(ctx context.Context, gateway Gateway, invoice Invoice) error {
	if invoice.Cents <= 0 {
		return fmt.Errorf("invoice %s has nothing to charge", invoice.ID)
	}
	err := gateway.Charge(ctx, invoice.Customer, invoice.Cents)
	if err != nil {
		log.Print(err)
		return fmt.Errorf("charge failed: %v", err)
	}
	return nil
}
