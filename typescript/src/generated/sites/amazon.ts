// Made from the public API of Bromate. What is changed here is lost the next time.

/**
 * amazon.com, not the shops of other countries. A product is given by its ASIN, such as `B0C69HB8PM`, or its address. Prices are in the
 * currency that the browser is set to there. All but `me`, `orders` and `order` works without signing in. Nothing here buys anything.
 */
export interface Amazon {
  /** Who is signed in, as the page greets them. */
  me(): Promise<{ name: string }>
  /**
   * What the shop has, a page of it at a time. `minPrice` and `maxPrice` are US dollars, whatever the prices are shown in. `after`:
   * `next` of the answer before.
   */
  search(
    query: string,
    options?: {
      sort?: 'relevance' | 'cheapest' | 'dearest' | 'reviews' | 'newest' | 'popular'
      minPrice?: number
      maxPrice?: number
      after?: string
    },
  ): Promise<{ products: Found[]; next: string | null }>
  /** All that its page says: price, delivery, features, details, pictures, and what else it comes in. */
  product(product: string): Promise<Product>
  /** Who sells it, new and used, the one that Amazon puts first at the beginning. Empty for one that has to be chosen from `variants`. */
  offers(product: string, options?: { after?: string }): Promise<{ offers: Offer[]; next: string | null }>
  /**
   * What sells best, 50 at a time. `category`: the `id` of one in `categories`, such as `electronics` or `electronics/172435`, or its
   * address. Without one there are only `categories`.
   */
  bestsellers(category?: string, options?: { after?: string }): Promise<Bestsellers>
  /** The user's orders, the newest first, ten at a time. Of the last three months, unless a `year` is given. */
  orders(options?: { year?: number; after?: string }): Promise<{ orders: OrderInList[]; next: string | null }>
  /** An order as a whole, by its number, with what the carriers say. */
  order(id: string): Promise<Order>
  /** What is in the cart now. */
  cart(): Promise<Cart>
  /**
   * Changes: puts a product into the cart. `quantity`: 1 unless given. `seller`: the `id` of one
   * from `offers`, whose first offer is taken instead of the one that Amazon puts first.
   */
  addToCart(product: string, options?: { quantity?: number; seller?: string }): Promise<Cart>
  /** Changes: how many of it are in the cart. `item`: its `id` there, or the product. */
  changeQuantity(item: string, quantity: number): Promise<Cart>
  /** Changes: takes it out of the cart. `item`: its `id` there, or the product. */
  removeFromCart(item: string): Promise<Cart>
  /** The products of a list that someone shared, by its address or id. */
  list(list: string, options?: { after?: string }): Promise<List>
}

export interface Money {
  amount: number
  /** Such as `USD`. */
  currency: string
}

export interface Item {
  asin: string
  title: string
  url: string
  image: string | null
}

export interface Listed extends Item {
  price: Money | null
  /** Out of 5. */
  rating: number | null
  /** How many people rated it. */
  ratings: number | null
}

export interface Found extends Listed {
  /** Before it was reduced. */
  listPrice: Money | null
  delivery: string | null
  /** Somebody paid for it to be there. */
  sponsored: boolean
}

export interface Product extends Listed {
  /** What stands below the title: the brand, or who wrote it. */
  byline: string | null
  listPrice: Money | null
  /** It can be put into the cart. */
  available: boolean
  /** As Amazon says it, such as `In Stock`. */
  availability: string | null
  seller: { id: string | null; name: string } | null
  shipsFrom: string | null
  delivery: Delivery | null
  /** In percent of all ratings, by the number of stars. */
  stars: Record<string, number>
  /** What people say about it, as Amazon sums it up. */
  reviewSummary: string | null
  features: string[]
  description: string | null
  details: Record<string, string>
  images: string[]
  /** From the widest. */
  categories: string[]
  /** All that it comes in, this one too: `{ Color: 'White' }`. */
  variants: { asin: string; options: Record<string, string> }[]
}

export interface Delivery {
  /** 0 when it is free. Null when Amazon doesn't say. */
  price: Money | null
  /** As Amazon says it, such as `Thursday, January 14`. */
  when: string | null
}

export interface Offer {
  /** `New`, or as in `Used - Very Good`. */
  condition: string
  price: Money | null
  /** `id` is null where Amazon itself sells. */
  seller: { id: string | null; name: string }
  /** Out of 5. */
  sellerRating: number | null
  shipsFrom: string | null
  delivery: Delivery | null
}

export interface Bestsellers {
  /** That of the category. */
  title: string
  products: (Listed & { rank: number })[]
  /** Those within it, those beside it, and what it is in. */
  categories: { id: string; name: string }[]
  next: string | null
}

export interface OrderInList {
  id: string
  url: string
  /** `2026-01-31`, or as Amazon writes it where its page isn't in English. */
  placed: string | null
  /** Null for one that was cancelled. */
  total: Money | null
  shipments: { status: string | null; note: string | null; items: Ordered[] }[]
}

export interface Ordered {
  /** Null for what isn't in the shop. */
  asin: string | null
  title: string
  quantity: number
}

export interface Order {
  id: string
  url: string
  placed: string | null
  total: Money | null
  /** In the order and the words of Amazon: `{ label: 'Item(s) Subtotal', amount: … }`. */
  sums: { label: string; amount: Money }[]
  shipments: {
    /** As Amazon says it, such as `Delivered January 9`. */
    status: string | null
    note: string | null
    tracking: Tracking | null
    items: (Ordered & { price: Money | null; seller: string | null })[]
  }[]
}

export interface Tracking {
  url: string
  status: string | null
  /** As in `Shipped with UPS`. */
  carrier: string | null
  number: string | null
}

export interface Cart {
  /** Of all pieces. */
  count: number
  subtotal: Money | null
  items: (Item & {
    id: string
    quantity: number
    /** Of all pieces of it. */
    total: Money | null
    availability: string | null
  })[]
}

export interface List {
  id: string
  title: string
  items: (Listed & { comment: string | null })[]
  next: string | null
}
