// Shared enums. The client mirrors these in client/src/lib/constants.js.

// What a visitor is mainly interested in. Drives their personal dashboard.
export const INTERESTS = ['it', 'crafts', 'clothes'];

// Shop sections that hold products and categories.
export const SHOP_SECTIONS = ['crafts', 'clothes'];

// Journal posts can belong to any part of the studio.
export const POST_SECTIONS = ['crafts', 'clothes', 'software', 'general'];

export const ENQUIRY_TYPES = ['design', 'quote', 'advertising', 'contact'];
export const ENQUIRY_STATUSES = ['new', 'in-review', 'accepted', 'declined', 'done'];

export const ORDER_STATUSES = ['awaiting-payment', 'confirmed', 'fulfilled', 'cancelled'];
export const PAYMENT_STATUSES = ['not-integrated', 'pending', 'paid', 'refunded'];

export const MEETING_MODES = ['video', 'audio'];
export const MEETING_TOPICS = ['general', 'advertising', 'software', 'crafts', 'clothes'];
export const MEETING_STATUSES = ['requested', 'invited', 'scheduled', 'declined', 'cancelled', 'completed'];
