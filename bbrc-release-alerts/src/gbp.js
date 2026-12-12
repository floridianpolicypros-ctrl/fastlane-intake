import { BBRC } from "./config.js";

const STARS = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };

/**
 * Normalizes a review event from either source into one shape.
 * Pub/Sub NEW_REVIEW messages carry the review resource name; the worker fetches the
 * review body from the Business Profile API (fetchReview) and passes it here.
 */
export function normalizeReview({ placeId, review }) {
  if (!review) return null;
  return {
    place_id: placeId || null,
    review_id: review.reviewId || String(review.name || "").split("/").pop(),
    reviewer_display_name: review.reviewer?.displayName ?? review.reviewer_display_name ?? "",
    star_rating: STARS[review.starRating] ?? Number(review.star_rating) ?? null,
    review_timestamp: review.createTime || review.review_timestamp || null,
    review_text: review.comment ?? review.review_text ?? "",
  };
}

// Only the Bail Bond Release Center listing. Carlos's other businesses are ignored.
export function isBbrcPlace(placeId) {
  return placeId === BBRC.placeId;
}

/** Decodes a Pub/Sub push body: { message: { data: base64(JSON) } } */
export function decodePubSub(body) {
  const raw = body?.message?.data;
  if (!raw) return null;
  const json = JSON.parse(atob(raw));
  return {
    type: json.notificationType || json.type,
    reviewName: json.review || json.reviewName || null, // accounts/{a}/locations/{l}/reviews/{r}
    locationName: json.location || null,
  };
}

/**
 * Structured email-to-webhook event (from a parser forwarding businessprofile-noreply@google.com mail).
 * Expected JSON: { from, place_id, review_id, reviewer_display_name, star_rating, review_timestamp, review_text }
 */
export function parseEmailEvent(evt) {
  if (!evt || String(evt.from || "").toLowerCase() !== BBRC.gbpEmailSender) return null;
  return normalizeReview({ placeId: evt.place_id, review: evt });
}
