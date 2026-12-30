package bromate

import (
	"encoding/json"
	"io"
)

// Page is what a list answers with.
type Page[Item any] struct {
	Data []*Item `json:"data"`
}

// Source is where a file comes from: an [*os.File], a [*bytes.Reader] or a [*strings.Reader].
type Source interface {
	io.ReaderAt
	io.Seeker
}

// Nullable is a field where null says something else than leaving it out, which its zero value does.
// Make one with [Value] or [Null].
type Nullable[T any] struct {
	value *T
	given bool
}

// Value is a [Nullable] with this value.
func Value[T any](value T) Nullable[T] {
	return Nullable[T]{value: &value, given: true}
}

// Null is a [Nullable] that is null.
func Null[T any]() Nullable[T] {
	return Nullable[T]{given: true}
}

// Ptr is a pointer to this value, for a field where 0 or false says something else than leaving it out.
func Ptr[T any](value T) *T {
	return &value
}

// MarshalJSON writes the value, or null.
func (n Nullable[T]) MarshalJSON() ([]byte, error) {
	return json.Marshal(n.value)
}
