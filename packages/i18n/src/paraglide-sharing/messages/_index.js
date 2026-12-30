import { getLocale, experimentalStaticLocale } from "../runtime.js"

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Erase_Reviewer_BackupsInputs */
/** @typedef {{}} Erase_Reviewer_ConfirmInputs */
/** @typedef {{}} Erase_Reviewer_DoneInputs */
/** @typedef {{ count: NonNullable<unknown> }} Erase_Reviewer_LinksInputs */
/** @typedef {{ count: NonNullable<unknown> }} Erase_Reviewer_MoreInputs */
/** @typedef {{}} Erase_Reviewer_New_LinkInputs */
/** @typedef {{}} Erase_Reviewer_No_TextInputs */
/** @typedef {{}} Erase_Reviewer_OpenInputs */
/** @typedef {{}} Erase_Reviewer_PasswordInputs */
/** @typedef {{ count: NonNullable<unknown> }} Erase_Reviewer_PostsInputs */
/** @typedef {{ who: NonNullable<unknown> }} Erase_Reviewer_TitleInputs */
/** @typedef {{}} Erase_Reviewer_TypedInputs */
/** @typedef {{}} Erase_Reviewer_VotesInputs */
/** @typedef {{}} Review_Links_ActiveInputs */
/** @typedef {{}} Review_Links_Can_CommentInputs */
/** @typedef {{}} Review_Links_Can_DecideInputs */
/** @typedef {{}} Review_Links_Can_Decide_OnlyInputs */
/** @typedef {{}} Review_Links_EmptyInputs */
/** @typedef {{ when: NonNullable<unknown> }} Review_Links_EndedInputs */
/** @typedef {{}} Review_Links_ErasedInputs */
/** @typedef {{}} Review_Links_ExpiredInputs */
/** @typedef {{}} Review_Links_IntroInputs */
/** @typedef {{}} Review_Links_KeepInputs */
/** @typedef {{ when: NonNullable<unknown> }} Review_Links_Last_OpenedInputs */
/** @typedef {{}} Review_Links_MoreInputs */
/** @typedef {{}} Review_Links_Never_OpenedInputs */
/** @typedef {{}} Review_Links_Not_AllowedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Review_Links_PostsInputs */
/** @typedef {{}} Review_Links_Read_OnlyInputs */
/** @typedef {{}} Review_Links_RevokeInputs */
/** @typedef {{}} Review_Links_Revoke_BodyInputs */
/** @typedef {{ who: NonNullable<unknown> }} Review_Links_Revoke_TitleInputs */
/** @typedef {{}} Review_Links_RevokedInputs */
/** @typedef {{ when: NonNullable<unknown> }} Review_Links_Revoked_AtInputs */
/** @typedef {{ who: NonNullable<unknown> }} Review_Links_Revoked_ToastInputs */
/** @typedef {{}} Review_Links_TitleInputs */
/** @typedef {{ when: NonNullable<unknown> }} Review_Links_UntilInputs */
import * as __en from "./en.js"
import * as __sk from "./sk.js"
import * as __cs from "./cs.js"
/**
* | output |
* | --- |
* | "Backups of the server keep the name and address until they rotate out. A finished export ends now, and one being made starts over." |
*
* @param {Erase_Reviewer_BackupsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const erase_reviewer_backups = /** @type {((inputs?: Erase_Reviewer_BackupsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Erase_Reviewer_BackupsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.erase_reviewer_backups(inputs)
	if (locale === "cs") return __cs.erase_reviewer_backups(inputs)
	return __en.erase_reviewer_backups(inputs)
});
/**
* | output |
* | --- |
* | "Erase reviewer" |
*
* @param {Erase_Reviewer_ConfirmInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const erase_reviewer_confirm = /** @type {((inputs?: Erase_Reviewer_ConfirmInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Erase_Reviewer_ConfirmInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.erase_reviewer_confirm(inputs)
	if (locale === "cs") return __cs.erase_reviewer_confirm(inputs)
	return __en.erase_reviewer_confirm(inputs)
});
/**
* | output |
* | --- |
* | "The reviewer is erased" |
*
* @param {Erase_Reviewer_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const erase_reviewer_done = /** @type {((inputs?: Erase_Reviewer_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Erase_Reviewer_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.erase_reviewer_done(inputs)
	if (locale === "cs") return __cs.erase_reviewer_done(inputs)
	return __en.erase_reviewer_done(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "Their review link stops working. Their name and address are removed from it, and from their comments and decisions. You can't undo this." |
* | * | "All {count} review links to this address stop working. The name and address are removed from them, and from this reviewer's comments and decisions. You can't..." |
*
* @param {Erase_Reviewer_LinksInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const erase_reviewer_links = /** @type {((inputs: Erase_Reviewer_LinksInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Erase_Reviewer_LinksInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.erase_reviewer_links(inputs)
	if (locale === "cs") return __cs.erase_reviewer_links(inputs)
	return __en.erase_reviewer_links(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "and {count} more" |
* | * | "and {count} more" |
*
* @param {Erase_Reviewer_MoreInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const erase_reviewer_more = /** @type {((inputs: Erase_Reviewer_MoreInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Erase_Reviewer_MoreInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.erase_reviewer_more(inputs)
	if (locale === "cs") return __cs.erase_reviewer_more(inputs)
	return __en.erase_reviewer_more(inputs)
});
/**
* | output |
* | --- |
* | "Someone just made a new link for this reviewer. Try again to erase it too." |
*
* @param {Erase_Reviewer_New_LinkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const erase_reviewer_new_link = /** @type {((inputs?: Erase_Reviewer_New_LinkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Erase_Reviewer_New_LinkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.erase_reviewer_new_link(inputs)
	if (locale === "cs") return __cs.erase_reviewer_new_link(inputs)
	return __en.erase_reviewer_new_link(inputs)
});
/**
* | output |
* | --- |
* | "Post without text" |
*
* @param {Erase_Reviewer_No_TextInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const erase_reviewer_no_text = /** @type {((inputs?: Erase_Reviewer_No_TextInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Erase_Reviewer_No_TextInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.erase_reviewer_no_text(inputs)
	if (locale === "cs") return __cs.erase_reviewer_no_text(inputs)
	return __en.erase_reviewer_no_text(inputs)
});
/**
* | output |
* | --- |
* | "Erase this reviewer" |
*
* @param {Erase_Reviewer_OpenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const erase_reviewer_open = /** @type {((inputs?: Erase_Reviewer_OpenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Erase_Reviewer_OpenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.erase_reviewer_open(inputs)
	if (locale === "cs") return __cs.erase_reviewer_open(inputs)
	return __en.erase_reviewer_open(inputs)
});
/**
* | output |
* | --- |
* | "Erasing a reviewer needs your password." |
*
* @param {Erase_Reviewer_PasswordInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const erase_reviewer_password = /** @type {((inputs?: Erase_Reviewer_PasswordInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Erase_Reviewer_PasswordInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.erase_reviewer_password(inputs)
	if (locale === "cs") return __cs.erase_reviewer_password(inputs)
	return __en.erase_reviewer_password(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} scheduled post still goes out on an approval from this reviewer. Cancel it if you don't want that:" |
* | * | "{count} scheduled posts still go out on an approval from this reviewer. Cancel them if you don't want that:" |
*
* @param {Erase_Reviewer_PostsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const erase_reviewer_posts = /** @type {((inputs: Erase_Reviewer_PostsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Erase_Reviewer_PostsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.erase_reviewer_posts(inputs)
	if (locale === "cs") return __cs.erase_reviewer_posts(inputs)
	return __en.erase_reviewer_posts(inputs)
});
/**
* | output |
* | --- |
* | "Erase {who}?" |
*
* @param {Erase_Reviewer_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const erase_reviewer_title = /** @type {((inputs: Erase_Reviewer_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Erase_Reviewer_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.erase_reviewer_title(inputs)
	if (locale === "cs") return __cs.erase_reviewer_title(inputs)
	return __en.erase_reviewer_title(inputs)
});
/**
* | output |
* | --- |
* | "What people wrote in posts and comments isn't searched, so a name in there stays. Other workspaces decide about their own links." |
*
* @param {Erase_Reviewer_TypedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const erase_reviewer_typed = /** @type {((inputs?: Erase_Reviewer_TypedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Erase_Reviewer_TypedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.erase_reviewer_typed(inputs)
	if (locale === "cs") return __cs.erase_reviewer_typed(inputs)
	return __en.erase_reviewer_typed(inputs)
});
/**
* | output |
* | --- |
* | "Their approvals on open requests stop counting. Finished approvals stay, without saying who gave them." |
*
* @param {Erase_Reviewer_VotesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const erase_reviewer_votes = /** @type {((inputs?: Erase_Reviewer_VotesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Erase_Reviewer_VotesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.erase_reviewer_votes(inputs)
	if (locale === "cs") return __cs.erase_reviewer_votes(inputs)
	return __en.erase_reviewer_votes(inputs)
});
/**
* | output |
* | --- |
* | "Active" |
*
* @param {Review_Links_ActiveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_active = /** @type {((inputs?: Review_Links_ActiveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_ActiveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_active(inputs)
	if (locale === "cs") return __cs.review_links_active(inputs)
	return __en.review_links_active(inputs)
});
/**
* | output |
* | --- |
* | "Can comment" |
*
* @param {Review_Links_Can_CommentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_can_comment = /** @type {((inputs?: Review_Links_Can_CommentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_Can_CommentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_can_comment(inputs)
	if (locale === "cs") return __cs.review_links_can_comment(inputs)
	return __en.review_links_can_comment(inputs)
});
/**
* | output |
* | --- |
* | "Can approve and comment" |
*
* @param {Review_Links_Can_DecideInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_can_decide = /** @type {((inputs?: Review_Links_Can_DecideInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_Can_DecideInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_can_decide(inputs)
	if (locale === "cs") return __cs.review_links_can_decide(inputs)
	return __en.review_links_can_decide(inputs)
});
/**
* | output |
* | --- |
* | "Can approve" |
*
* @param {Review_Links_Can_Decide_OnlyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_can_decide_only = /** @type {((inputs?: Review_Links_Can_Decide_OnlyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_Can_Decide_OnlyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_can_decide_only(inputs)
	if (locale === "cs") return __cs.review_links_can_decide_only(inputs)
	return __en.review_links_can_decide_only(inputs)
});
/**
* | output |
* | --- |
* | "No review links yet. Select posts in the calendar's list view and share them for review." |
*
* @param {Review_Links_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_empty = /** @type {((inputs?: Review_Links_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_empty(inputs)
	if (locale === "cs") return __cs.review_links_empty(inputs)
	return __en.review_links_empty(inputs)
});
/**
* | output |
* | --- |
* | "Ended {when}" |
*
* @param {Review_Links_EndedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_ended = /** @type {((inputs: Review_Links_EndedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_EndedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_ended(inputs)
	if (locale === "cs") return __cs.review_links_ended(inputs)
	return __en.review_links_ended(inputs)
});
/**
* | output |
* | --- |
* | "Erased reviewer" |
*
* @param {Review_Links_ErasedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_erased = /** @type {((inputs?: Review_Links_ErasedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_ErasedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_erased(inputs)
	if (locale === "cs") return __cs.review_links_erased(inputs)
	return __en.review_links_erased(inputs)
});
/**
* | output |
* | --- |
* | "Expired" |
*
* @param {Review_Links_ExpiredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_expired = /** @type {((inputs?: Review_Links_ExpiredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_ExpiredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_expired(inputs)
	if (locale === "cs") return __cs.review_links_expired(inputs)
	return __en.review_links_expired(inputs)
});
/**
* | output |
* | --- |
* | "Links that let one person outside the workspace read posts, comment and, if you allowed it, approve. Make one from the calendar's list view." |
*
* @param {Review_Links_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_intro = /** @type {((inputs?: Review_Links_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_intro(inputs)
	if (locale === "cs") return __cs.review_links_intro(inputs)
	return __en.review_links_intro(inputs)
});
/**
* | output |
* | --- |
* | "Keep" |
*
* @param {Review_Links_KeepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_keep = /** @type {((inputs?: Review_Links_KeepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_KeepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_keep(inputs)
	if (locale === "cs") return __cs.review_links_keep(inputs)
	return __en.review_links_keep(inputs)
});
/**
* | output |
* | --- |
* | "Last opened {when}" |
*
* @param {Review_Links_Last_OpenedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_last_opened = /** @type {((inputs: Review_Links_Last_OpenedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_Last_OpenedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_last_opened(inputs)
	if (locale === "cs") return __cs.review_links_last_opened(inputs)
	return __en.review_links_last_opened(inputs)
});
/**
* | output |
* | --- |
* | "Load more" |
*
* @param {Review_Links_MoreInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_more = /** @type {((inputs?: Review_Links_MoreInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_MoreInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_more(inputs)
	if (locale === "cs") return __cs.review_links_more(inputs)
	return __en.review_links_more(inputs)
});
/**
* | output |
* | --- |
* | "Not opened yet" |
*
* @param {Review_Links_Never_OpenedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_never_opened = /** @type {((inputs?: Review_Links_Never_OpenedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_Never_OpenedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_never_opened(inputs)
	if (locale === "cs") return __cs.review_links_never_opened(inputs)
	return __en.review_links_never_opened(inputs)
});
/**
* | output |
* | --- |
* | "Your role can't make or see review links." |
*
* @param {Review_Links_Not_AllowedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_not_allowed = /** @type {((inputs?: Review_Links_Not_AllowedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_Not_AllowedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_not_allowed(inputs)
	if (locale === "cs") return __cs.review_links_not_allowed(inputs)
	return __en.review_links_not_allowed(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} post" |
* | * | "{count} posts" |
*
* @param {Review_Links_PostsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_posts = /** @type {((inputs: Review_Links_PostsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_PostsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_posts(inputs)
	if (locale === "cs") return __cs.review_links_posts(inputs)
	return __en.review_links_posts(inputs)
});
/**
* | output |
* | --- |
* | "Read only" |
*
* @param {Review_Links_Read_OnlyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_read_only = /** @type {((inputs?: Review_Links_Read_OnlyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_Read_OnlyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_read_only(inputs)
	if (locale === "cs") return __cs.review_links_read_only(inputs)
	return __en.review_links_read_only(inputs)
});
/**
* | output |
* | --- |
* | "Revoke" |
*
* @param {Review_Links_RevokeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_revoke = /** @type {((inputs?: Review_Links_RevokeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_RevokeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_revoke(inputs)
	if (locale === "cs") return __cs.review_links_revoke(inputs)
	return __en.review_links_revoke(inputs)
});
/**
* | output |
* | --- |
* | "It stops working at once, and any approval given through it on an open request stops counting. You can't undo this." |
*
* @param {Review_Links_Revoke_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_revoke_body = /** @type {((inputs?: Review_Links_Revoke_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_Revoke_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_revoke_body(inputs)
	if (locale === "cs") return __cs.review_links_revoke_body(inputs)
	return __en.review_links_revoke_body(inputs)
});
/**
* | output |
* | --- |
* | "Revoke the link for {who}?" |
*
* @param {Review_Links_Revoke_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_revoke_title = /** @type {((inputs: Review_Links_Revoke_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_Revoke_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_revoke_title(inputs)
	if (locale === "cs") return __cs.review_links_revoke_title(inputs)
	return __en.review_links_revoke_title(inputs)
});
/**
* | output |
* | --- |
* | "Revoked" |
*
* @param {Review_Links_RevokedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_revoked = /** @type {((inputs?: Review_Links_RevokedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_RevokedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_revoked(inputs)
	if (locale === "cs") return __cs.review_links_revoked(inputs)
	return __en.review_links_revoked(inputs)
});
/**
* | output |
* | --- |
* | "Revoked {when}" |
*
* @param {Review_Links_Revoked_AtInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_revoked_at = /** @type {((inputs: Review_Links_Revoked_AtInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_Revoked_AtInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_revoked_at(inputs)
	if (locale === "cs") return __cs.review_links_revoked_at(inputs)
	return __en.review_links_revoked_at(inputs)
});
/**
* | output |
* | --- |
* | "The link for {who} is revoked" |
*
* @param {Review_Links_Revoked_ToastInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_revoked_toast = /** @type {((inputs: Review_Links_Revoked_ToastInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_Revoked_ToastInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_revoked_toast(inputs)
	if (locale === "cs") return __cs.review_links_revoked_toast(inputs)
	return __en.review_links_revoked_toast(inputs)
});
/**
* | output |
* | --- |
* | "Review links" |
*
* @param {Review_Links_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_title = /** @type {((inputs?: Review_Links_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_title(inputs)
	if (locale === "cs") return __cs.review_links_title(inputs)
	return __en.review_links_title(inputs)
});
/**
* | output |
* | --- |
* | "Works until {when}" |
*
* @param {Review_Links_UntilInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_links_until = /** @type {((inputs: Review_Links_UntilInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Links_UntilInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_links_until(inputs)
	if (locale === "cs") return __cs.review_links_until(inputs)
	return __en.review_links_until(inputs)
});