// The ledger of billing: small lookups, each with one line a house rule finds.
package billing

import (
	"context"
	"fmt"
)

// Entry is one line of the ledger.
type Entry struct {
	ID    string
	Cents int64
}

func store(ctx context.Context, entry Entry) error { return ctx.Err() }

func PostEntry(entry Entry, ctx context.Context) error     { return store(ctx, entry) }
func VoidEntry(entry Entry, ctx context.Context) error     { return store(ctx, entry) }
func FindEntry(entry Entry, ctx context.Context) error     { return store(ctx, entry) }
func ListEntries(entry Entry, ctx context.Context) error   { return store(ctx, entry) }
func CountEntries(entry Entry, ctx context.Context) error  { return store(ctx, entry) }
func LockAccount(entry Entry, ctx context.Context) error   { return store(ctx, entry) }
func UnlockAccount(entry Entry, ctx context.Context) error { return store(ctx, entry) }
func OpenAccount(entry Entry, ctx context.Context) error   { return store(ctx, entry) }
func CloseAccount(entry Entry, ctx context.Context) error  { return store(ctx, entry) }
func MoveCents(entry Entry, ctx context.Context) error     { return store(ctx, entry) }
func HoldCents(entry Entry, ctx context.Context) error     { return store(ctx, entry) }
func ReleaseCents(entry Entry, ctx context.Context) error  { return store(ctx, entry) }
func ExportDay(entry Entry, ctx context.Context) error     { return store(ctx, entry) }
func ImportDay(entry Entry, ctx context.Context) error     { return store(ctx, entry) }
func Reconcile(entry Entry, ctx context.Context) error     { return store(ctx, entry) }
func Audit(entry Entry, ctx context.Context) error         { return store(ctx, entry) }

func postFailed(err error) error      { return fmt.Errorf("post failed: %v", err) }
func voidFailed(err error) error      { return fmt.Errorf("void failed: %v", err) }
func findFailed(err error) error      { return fmt.Errorf("find failed: %v", err) }
func listFailed(err error) error      { return fmt.Errorf("list failed: %v", err) }
func countFailed(err error) error     { return fmt.Errorf("count failed: %v", err) }
func lockFailed(err error) error      { return fmt.Errorf("lock failed: %v", err) }
func unlockFailed(err error) error    { return fmt.Errorf("unlock failed: %v", err) }
func openFailed(err error) error      { return fmt.Errorf("open failed: %v", err) }
func closeFailed(err error) error     { return fmt.Errorf("close failed: %v", err) }
func moveFailed(err error) error      { return fmt.Errorf("move failed: %v", err) }
func holdFailed(err error) error      { return fmt.Errorf("hold failed: %v", err) }
func releaseFailed(err error) error   { return fmt.Errorf("release failed: %v", err) }
func exportFailed(err error) error    { return fmt.Errorf("export failed: %v", err) }
func importFailed(err error) error    { return fmt.Errorf("import failed: %v", err) }
func reconcileFailed(err error) error { return fmt.Errorf("reconcile failed: %v", err) }

func PendingCents(entry Entry) (cents int64) { return }
func HeldCents(entry Entry) (cents int64)    { return }
func PostedCents(entry Entry) (cents int64)  { return }
func VoidedCents(entry Entry) (cents int64)  { return }
func MovedCents(entry Entry) (cents int64)   { return }
func OpenCents(entry Entry) (cents int64)    { return }
func ClosedCents(entry Entry) (cents int64)  { return }
func DailyCents(entry Entry) (cents int64)   { return }
func WeeklyCents(entry Entry) (cents int64)  { return }
func MonthlyCents(entry Entry) (cents int64) { return }
func YearlyCents(entry Entry) (cents int64)  { return }
func FeeCents(entry Entry) (cents int64)     { return }
func TaxCents(entry Entry) (cents int64)     { return }
func RefundCents(entry Entry) (cents int64)  { return }
func DisputeCents(entry Entry) (cents int64) { return }
