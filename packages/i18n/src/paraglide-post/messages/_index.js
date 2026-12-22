import { getLocale, experimentalStaticLocale } from "../runtime.js"

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Comments_Author_KeyInputs */
/** @typedef {{}} Comments_Author_MemberInputs */
/** @typedef {{ name: NonNullable<unknown> }} Comments_Author_ReviewerInputs */
/** @typedef {{}} Comments_Author_Reviewer_UnnamedInputs */
/** @typedef {{}} Comments_EmptyInputs */
/** @typedef {{}} Comments_FailedInputs */
/** @typedef {{}} Comments_ForbiddenInputs */
/** @typedef {{}} Comments_LabelInputs */
/** @typedef {{}} Comments_MoreInputs */
/** @typedef {{}} Comments_Not_SentInputs */
/** @typedef {{}} Comments_Parent_GoneInputs */
/** @typedef {{}} Comments_Post_GoneInputs */
/** @typedef {{}} Comments_ReplyInputs */
/** @typedef {{}} Comments_Reply_CancelInputs */
/** @typedef {{}} Comments_Reply_LabelInputs */
/** @typedef {{}} Comments_Reply_SubmitInputs */
/** @typedef {{}} Comments_SendingInputs */
/** @typedef {{}} Comments_SubmitInputs */
/** @typedef {{}} Comments_TitleInputs */
/** @typedef {{}} Comments_VerifiedInputs */
/** @typedef {{}} Item_First_CommentInputs */
/** @typedef {{ position: NonNullable<unknown> }} Item_ReplyInputs */
import * as __en from "./en.js"
import * as __sk from "./sk.js"
import * as __cs from "./cs.js"
/**
* | output |
* | --- |
* | "API key" |
*
* @param {Comments_Author_KeyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_author_key = /** @type {((inputs?: Comments_Author_KeyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_Author_KeyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_author_key(inputs)
	if (locale === "cs") return __cs.comments_author_key(inputs)
	return __en.comments_author_key(inputs)
});
/**
* | output |
* | --- |
* | "Team member" |
*
* @param {Comments_Author_MemberInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_author_member = /** @type {((inputs?: Comments_Author_MemberInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_Author_MemberInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_author_member(inputs)
	if (locale === "cs") return __cs.comments_author_member(inputs)
	return __en.comments_author_member(inputs)
});
/**
* | output |
* | --- |
* | "{name} (reviewer)" |
*
* @param {Comments_Author_ReviewerInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_author_reviewer = /** @type {((inputs: Comments_Author_ReviewerInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_Author_ReviewerInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_author_reviewer(inputs)
	if (locale === "cs") return __cs.comments_author_reviewer(inputs)
	return __en.comments_author_reviewer(inputs)
});
/**
* | output |
* | --- |
* | "Reviewer" |
*
* @param {Comments_Author_Reviewer_UnnamedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_author_reviewer_unnamed = /** @type {((inputs?: Comments_Author_Reviewer_UnnamedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_Author_Reviewer_UnnamedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_author_reviewer_unnamed(inputs)
	if (locale === "cs") return __cs.comments_author_reviewer_unnamed(inputs)
	return __en.comments_author_reviewer_unnamed(inputs)
});
/**
* | output |
* | --- |
* | "No comments yet." |
*
* @param {Comments_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_empty = /** @type {((inputs?: Comments_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_empty(inputs)
	if (locale === "cs") return __cs.comments_empty(inputs)
	return __en.comments_empty(inputs)
});
/**
* | output |
* | --- |
* | "The comments couldn't be loaded." |
*
* @param {Comments_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_failed = /** @type {((inputs?: Comments_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_failed(inputs)
	if (locale === "cs") return __cs.comments_failed(inputs)
	return __en.comments_failed(inputs)
});
/**
* | output |
* | --- |
* | "You can no longer comment here." |
*
* @param {Comments_ForbiddenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_forbidden = /** @type {((inputs?: Comments_ForbiddenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_ForbiddenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_forbidden(inputs)
	if (locale === "cs") return __cs.comments_forbidden(inputs)
	return __en.comments_forbidden(inputs)
});
/**
* | output |
* | --- |
* | "Add a comment" |
*
* @param {Comments_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_label = /** @type {((inputs?: Comments_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_label(inputs)
	if (locale === "cs") return __cs.comments_label(inputs)
	return __en.comments_label(inputs)
});
/**
* | output |
* | --- |
* | "Show more comments" |
*
* @param {Comments_MoreInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_more = /** @type {((inputs?: Comments_MoreInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_MoreInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_more(inputs)
	if (locale === "cs") return __cs.comments_more(inputs)
	return __en.comments_more(inputs)
});
/**
* | output |
* | --- |
* | "Your comment wasn't sent. Try again." |
*
* @param {Comments_Not_SentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_not_sent = /** @type {((inputs?: Comments_Not_SentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_Not_SentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_not_sent(inputs)
	if (locale === "cs") return __cs.comments_not_sent(inputs)
	return __en.comments_not_sent(inputs)
});
/**
* | output |
* | --- |
* | "The comment you're answering was deleted. Send your text as a new comment instead." |
*
* @param {Comments_Parent_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_parent_gone = /** @type {((inputs?: Comments_Parent_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_Parent_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_parent_gone(inputs)
	if (locale === "cs") return __cs.comments_parent_gone(inputs)
	return __en.comments_parent_gone(inputs)
});
/**
* | output |
* | --- |
* | "This post was deleted, so your comment wasn't sent." |
*
* @param {Comments_Post_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_post_gone = /** @type {((inputs?: Comments_Post_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_Post_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_post_gone(inputs)
	if (locale === "cs") return __cs.comments_post_gone(inputs)
	return __en.comments_post_gone(inputs)
});
/**
* | output |
* | --- |
* | "Reply" |
*
* @param {Comments_ReplyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_reply = /** @type {((inputs?: Comments_ReplyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_ReplyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_reply(inputs)
	if (locale === "cs") return __cs.comments_reply(inputs)
	return __en.comments_reply(inputs)
});
/**
* | output |
* | --- |
* | "Cancel" |
*
* @param {Comments_Reply_CancelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_reply_cancel = /** @type {((inputs?: Comments_Reply_CancelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_Reply_CancelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_reply_cancel(inputs)
	if (locale === "cs") return __cs.comments_reply_cancel(inputs)
	return __en.comments_reply_cancel(inputs)
});
/**
* | output |
* | --- |
* | "Your reply" |
*
* @param {Comments_Reply_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_reply_label = /** @type {((inputs?: Comments_Reply_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_Reply_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_reply_label(inputs)
	if (locale === "cs") return __cs.comments_reply_label(inputs)
	return __en.comments_reply_label(inputs)
});
/**
* | output |
* | --- |
* | "Send reply" |
*
* @param {Comments_Reply_SubmitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_reply_submit = /** @type {((inputs?: Comments_Reply_SubmitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_Reply_SubmitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_reply_submit(inputs)
	if (locale === "cs") return __cs.comments_reply_submit(inputs)
	return __en.comments_reply_submit(inputs)
});
/**
* | output |
* | --- |
* | "Sending…" |
*
* @param {Comments_SendingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_sending = /** @type {((inputs?: Comments_SendingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_SendingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_sending(inputs)
	if (locale === "cs") return __cs.comments_sending(inputs)
	return __en.comments_sending(inputs)
});
/**
* | output |
* | --- |
* | "Send comment" |
*
* @param {Comments_SubmitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_submit = /** @type {((inputs?: Comments_SubmitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_SubmitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_submit(inputs)
	if (locale === "cs") return __cs.comments_submit(inputs)
	return __en.comments_submit(inputs)
});
/**
* | output |
* | --- |
* | "Comments" |
*
* @param {Comments_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_title = /** @type {((inputs?: Comments_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_title(inputs)
	if (locale === "cs") return __cs.comments_title(inputs)
	return __en.comments_title(inputs)
});
/**
* | output |
* | --- |
* | "Email confirmed" |
*
* @param {Comments_VerifiedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_verified = /** @type {((inputs?: Comments_VerifiedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_VerifiedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_verified(inputs)
	if (locale === "cs") return __cs.comments_verified(inputs)
	return __en.comments_verified(inputs)
});
/**
* | output |
* | --- |
* | "First comment" |
*
* @param {Item_First_CommentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const item_first_comment = /** @type {((inputs?: Item_First_CommentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Item_First_CommentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.item_first_comment(inputs)
	if (locale === "cs") return __cs.item_first_comment(inputs)
	return __en.item_first_comment(inputs)
});
/**
* | output |
* | --- |
* | "Reply {position}" |
*
* @param {Item_ReplyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const item_reply = /** @type {((inputs: Item_ReplyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Item_ReplyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.item_reply(inputs)
	if (locale === "cs") return __cs.item_reply(inputs)
	return __en.item_reply(inputs)
});