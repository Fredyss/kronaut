import { getLocale, experimentalStaticLocale } from "../runtime.js"

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{ text: NonNullable<unknown> }} Review_Alt_TextInputs */
/** @typedef {{}} Review_Approval_TitleInputs */
/** @typedef {{}} Review_ApproveInputs */
/** @typedef {{}} Review_Closed_BodyInputs */
/** @typedef {{}} Review_Closed_TitleInputs */
/** @typedef {{}} Review_Code_FailedInputs */
/** @typedef {{}} Review_Code_LabelInputs */
/** @typedef {{}} Review_Code_NoneInputs */
/** @typedef {{}} Review_Code_SentInputs */
/** @typedef {{}} Review_Code_UnavailableInputs */
/** @typedef {{}} Review_Code_WaitInputs */
/** @typedef {{}} Review_Code_WrongInputs */
/** @typedef {{}} Review_Comment_FailedInputs */
/** @typedef {{}} Review_Comment_LabelInputs */
/** @typedef {{}} Review_Comment_MissingInputs */
/** @typedef {{}} Review_Comment_Not_AllowedInputs */
/** @typedef {{}} Review_Comment_Not_In_SetInputs */
/** @typedef {{}} Review_Comment_Parent_GoneInputs */
/** @typedef {{}} Review_Comment_SendingInputs */
/** @typedef {{}} Review_Comment_SubmitInputs */
/** @typedef {{}} Review_Comment_TeamInputs */
/** @typedef {{}} Review_Comment_Too_ManyInputs */
/** @typedef {{}} Review_Comment_VerifiedInputs */
/** @typedef {{}} Review_Comments_EmptyInputs */
/** @typedef {{}} Review_Comments_FailedInputs */
/** @typedef {{}} Review_Comments_MoreInputs */
/** @typedef {{}} Review_Comments_TitleInputs */
/** @typedef {{}} Review_Creator_RequestedInputs */
/** @typedef {{}} Review_Creator_VotedInputs */
/** @typedef {{}} Review_Decide_ClosedInputs */
/** @typedef {{}} Review_Decide_Code_ExpiredInputs */
/** @typedef {{}} Review_Decide_ConsentInputs */
/** @typedef {{}} Review_Decide_FailedInputs */
/** @typedef {{}} Review_Decide_LockedInputs */
/** @typedef {{}} Review_Decide_RefusedInputs */
/** @typedef {{}} Review_Decided_ApproveInputs */
/** @typedef {{}} Review_Decided_RejectInputs */
/** @typedef {{}} Review_Decided_Request_ChangesInputs */
/** @typedef {{}} Review_DecidingInputs */
/** @typedef {{ time: NonNullable<unknown> }} Review_DelayInputs */
/** @typedef {{}} Review_EmptyInputs */
/** @typedef {{}} Review_First_CommentInputs */
/** @typedef {{ name: NonNullable<unknown>, date: NonNullable<unknown> }} Review_GreetingInputs */
/** @typedef {{}} Review_Image_UnavailableInputs */
/** @typedef {{ date: NonNullable<unknown> }} Review_IntroInputs */
/** @typedef {{}} Review_LanguageInputs */
/** @typedef {{}} Review_Load_FailedInputs */
/** @typedef {{}} Review_LockedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Review_May_MoveInputs */
/** @typedef {{}} Review_Needs_ConsentInputs */
/** @typedef {{}} Review_No_TextInputs */
/** @typedef {{}} Review_No_Time_BoundInputs */
/** @typedef {{}} Review_Note_TitleInputs */
/** @typedef {{}} Review_Open_FailedInputs */
/** @typedef {{}} Review_OpeningInputs */
/** @typedef {{}} Review_Outside_ApprovalInputs */
/** @typedef {{}} Review_Policy_OffInputs */
/** @typedef {{ count: NonNullable<unknown> }} Review_Post_CountInputs */
/** @typedef {{}} Review_Refresh_FailedInputs */
/** @typedef {{}} Review_RejectInputs */
/** @typedef {{}} Review_ReplyInputs */
/** @typedef {{}} Review_Request_ChangesInputs */
/** @typedef {{}} Review_RetryInputs */
/** @typedef {{ time: NonNullable<unknown>, zone: NonNullable<unknown> }} Review_ScheduledInputs */
/** @typedef {{}} Review_Send_CodeInputs */
/** @typedef {{}} Review_Sending_CodeInputs */
/** @typedef {{}} Review_TitleInputs */
/** @typedef {{}} Review_UnscheduledInputs */
/** @typedef {{}} Review_Unseen_SettingsInputs */
/** @typedef {{ time: NonNullable<unknown> }} Review_Verified_UntilInputs */
/** @typedef {{}} Review_VerifyInputs */
/** @typedef {{}} Review_Verify_BodyInputs */
/** @typedef {{}} Review_Verify_TitleInputs */
/** @typedef {{}} Review_Verify_To_DecideInputs */
/** @typedef {{}} Review_VerifyingInputs */
/** @typedef {{}} Review_VideoInputs */
/** @typedef {{}} Review_Video_UnavailableInputs */
import * as __en from "./en.js"
import * as __sk from "./sk.js"
import * as __cs from "./cs.js"
/**
* | output |
* | --- |
* | "Text for people who can't see it: {text}" |
*
* @param {Review_Alt_TextInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_alt_text = /** @type {((inputs: Review_Alt_TextInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Alt_TextInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_alt_text(inputs)
	if (locale === "cs") return __cs.review_alt_text(inputs)
	return __en.review_alt_text(inputs)
});
/**
* | output |
* | --- |
* | "Approval" |
*
* @param {Review_Approval_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_approval_title = /** @type {((inputs?: Review_Approval_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Approval_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_approval_title(inputs)
	if (locale === "cs") return __cs.review_approval_title(inputs)
	return __en.review_approval_title(inputs)
});
/**
* | output |
* | --- |
* | "Approve" |
*
* @param {Review_ApproveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_approve = /** @type {((inputs?: Review_ApproveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_ApproveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_approve(inputs)
	if (locale === "cs") return __cs.review_approve(inputs)
	return __en.review_approve(inputs)
});
/**
* | output |
* | --- |
* | "Open the link from your message again. If that doesn't help, it may have expired or been revoked, so ask the person who sent it to you for a new one." |
*
* @param {Review_Closed_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_closed_body = /** @type {((inputs?: Review_Closed_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Closed_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_closed_body(inputs)
	if (locale === "cs") return __cs.review_closed_body(inputs)
	return __en.review_closed_body(inputs)
});
/**
* | output |
* | --- |
* | "This review link doesn't work" |
*
* @param {Review_Closed_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_closed_title = /** @type {((inputs?: Review_Closed_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Closed_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_closed_title(inputs)
	if (locale === "cs") return __cs.review_closed_title(inputs)
	return __en.review_closed_title(inputs)
});
/**
* | output |
* | --- |
* | "That didn't work. Try again." |
*
* @param {Review_Code_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_code_failed = /** @type {((inputs?: Review_Code_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Code_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_code_failed(inputs)
	if (locale === "cs") return __cs.review_code_failed(inputs)
	return __en.review_code_failed(inputs)
});
/**
* | output |
* | --- |
* | "Code from the email" |
*
* @param {Review_Code_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_code_label = /** @type {((inputs?: Review_Code_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Code_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_code_label(inputs)
	if (locale === "cs") return __cs.review_code_label(inputs)
	return __en.review_code_label(inputs)
});
/**
* | output |
* | --- |
* | "This code has expired or was sent to another device. Ask for a new one." |
*
* @param {Review_Code_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_code_none = /** @type {((inputs?: Review_Code_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Code_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_code_none(inputs)
	if (locale === "cs") return __cs.review_code_none(inputs)
	return __en.review_code_none(inputs)
});
/**
* | output |
* | --- |
* | "We've sent you a code. It works for 10 minutes." |
*
* @param {Review_Code_SentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_code_sent = /** @type {((inputs?: Review_Code_SentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Code_SentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_code_sent(inputs)
	if (locale === "cs") return __cs.review_code_sent(inputs)
	return __en.review_code_sent(inputs)
});
/**
* | output |
* | --- |
* | "The code couldn't be sent. Try again later." |
*
* @param {Review_Code_UnavailableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_code_unavailable = /** @type {((inputs?: Review_Code_UnavailableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Code_UnavailableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_code_unavailable(inputs)
	if (locale === "cs") return __cs.review_code_unavailable(inputs)
	return __en.review_code_unavailable(inputs)
});
/**
* | output |
* | --- |
* | "A code was just sent. Wait a minute before asking for another." |
*
* @param {Review_Code_WaitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_code_wait = /** @type {((inputs?: Review_Code_WaitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Code_WaitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_code_wait(inputs)
	if (locale === "cs") return __cs.review_code_wait(inputs)
	return __en.review_code_wait(inputs)
});
/**
* | output |
* | --- |
* | "That code is wrong. After five wrong codes, this link can no longer approve or reject." |
*
* @param {Review_Code_WrongInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_code_wrong = /** @type {((inputs?: Review_Code_WrongInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Code_WrongInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_code_wrong(inputs)
	if (locale === "cs") return __cs.review_code_wrong(inputs)
	return __en.review_code_wrong(inputs)
});
/**
* | output |
* | --- |
* | "Your comment wasn't sent. Try again." |
*
* @param {Review_Comment_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_comment_failed = /** @type {((inputs?: Review_Comment_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Comment_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_comment_failed(inputs)
	if (locale === "cs") return __cs.review_comment_failed(inputs)
	return __en.review_comment_failed(inputs)
});
/**
* | output |
* | --- |
* | "Add a comment" |
*
* @param {Review_Comment_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_comment_label = /** @type {((inputs?: Review_Comment_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Comment_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_comment_label(inputs)
	if (locale === "cs") return __cs.review_comment_label(inputs)
	return __en.review_comment_label(inputs)
});
/**
* | output |
* | --- |
* | "This post no longer exists, so your comment wasn't sent." |
*
* @param {Review_Comment_MissingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_comment_missing = /** @type {((inputs?: Review_Comment_MissingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Comment_MissingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_comment_missing(inputs)
	if (locale === "cs") return __cs.review_comment_missing(inputs)
	return __en.review_comment_missing(inputs)
});
/**
* | output |
* | --- |
* | "This link doesn't allow comments." |
*
* @param {Review_Comment_Not_AllowedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_comment_not_allowed = /** @type {((inputs?: Review_Comment_Not_AllowedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Comment_Not_AllowedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_comment_not_allowed(inputs)
	if (locale === "cs") return __cs.review_comment_not_allowed(inputs)
	return __en.review_comment_not_allowed(inputs)
});
/**
* | output |
* | --- |
* | "This post is no longer part of this link, so it can't be commented on." |
*
* @param {Review_Comment_Not_In_SetInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_comment_not_in_set = /** @type {((inputs?: Review_Comment_Not_In_SetInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Comment_Not_In_SetInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_comment_not_in_set(inputs)
	if (locale === "cs") return __cs.review_comment_not_in_set(inputs)
	return __en.review_comment_not_in_set(inputs)
});
/**
* | output |
* | --- |
* | "The comment you answered was deleted, so your reply wasn't sent." |
*
* @param {Review_Comment_Parent_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_comment_parent_gone = /** @type {((inputs?: Review_Comment_Parent_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Comment_Parent_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_comment_parent_gone(inputs)
	if (locale === "cs") return __cs.review_comment_parent_gone(inputs)
	return __en.review_comment_parent_gone(inputs)
});
/**
* | output |
* | --- |
* | "Sending…" |
*
* @param {Review_Comment_SendingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_comment_sending = /** @type {((inputs?: Review_Comment_SendingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Comment_SendingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_comment_sending(inputs)
	if (locale === "cs") return __cs.review_comment_sending(inputs)
	return __en.review_comment_sending(inputs)
});
/**
* | output |
* | --- |
* | "Send comment" |
*
* @param {Review_Comment_SubmitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_comment_submit = /** @type {((inputs?: Review_Comment_SubmitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Comment_SubmitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_comment_submit(inputs)
	if (locale === "cs") return __cs.review_comment_submit(inputs)
	return __en.review_comment_submit(inputs)
});
/**
* | output |
* | --- |
* | "Team" |
*
* @param {Review_Comment_TeamInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_comment_team = /** @type {((inputs?: Review_Comment_TeamInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Comment_TeamInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_comment_team(inputs)
	if (locale === "cs") return __cs.review_comment_team(inputs)
	return __en.review_comment_team(inputs)
});
/**
* | output |
* | --- |
* | "Too many comments through this link. Try again later." |
*
* @param {Review_Comment_Too_ManyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_comment_too_many = /** @type {((inputs?: Review_Comment_Too_ManyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Comment_Too_ManyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_comment_too_many(inputs)
	if (locale === "cs") return __cs.review_comment_too_many(inputs)
	return __en.review_comment_too_many(inputs)
});
/**
* | output |
* | --- |
* | "Email confirmed" |
*
* @param {Review_Comment_VerifiedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_comment_verified = /** @type {((inputs?: Review_Comment_VerifiedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Comment_VerifiedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_comment_verified(inputs)
	if (locale === "cs") return __cs.review_comment_verified(inputs)
	return __en.review_comment_verified(inputs)
});
/**
* | output |
* | --- |
* | "No comments yet." |
*
* @param {Review_Comments_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_comments_empty = /** @type {((inputs?: Review_Comments_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Comments_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_comments_empty(inputs)
	if (locale === "cs") return __cs.review_comments_empty(inputs)
	return __en.review_comments_empty(inputs)
});
/**
* | output |
* | --- |
* | "The comments couldn't be loaded." |
*
* @param {Review_Comments_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_comments_failed = /** @type {((inputs?: Review_Comments_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Comments_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_comments_failed(inputs)
	if (locale === "cs") return __cs.review_comments_failed(inputs)
	return __en.review_comments_failed(inputs)
});
/**
* | output |
* | --- |
* | "Show more comments" |
*
* @param {Review_Comments_MoreInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_comments_more = /** @type {((inputs?: Review_Comments_MoreInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Comments_MoreInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_comments_more(inputs)
	if (locale === "cs") return __cs.review_comments_more(inputs)
	return __en.review_comments_more(inputs)
});
/**
* | output |
* | --- |
* | "Comments" |
*
* @param {Review_Comments_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_comments_title = /** @type {((inputs?: Review_Comments_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Comments_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_comments_title(inputs)
	if (locale === "cs") return __cs.review_comments_title(inputs)
	return __en.review_comments_title(inputs)
});
/**
* | output |
* | --- |
* | "Your approval wouldn't count here: the person who sent you this link, or their agent, asked for the approval. Someone else on the team has to approve. You ca..." |
*
* @param {Review_Creator_RequestedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_creator_requested = /** @type {((inputs?: Review_Creator_RequestedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Creator_RequestedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_creator_requested(inputs)
	if (locale === "cs") return __cs.review_creator_requested(inputs)
	return __en.review_creator_requested(inputs)
});
/**
* | output |
* | --- |
* | "Your approval won't add a vote: the person who sent you this link has already approved this post." |
*
* @param {Review_Creator_VotedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_creator_voted = /** @type {((inputs?: Review_Creator_VotedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Creator_VotedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_creator_voted(inputs)
	if (locale === "cs") return __cs.review_creator_voted(inputs)
	return __en.review_creator_voted(inputs)
});
/**
* | output |
* | --- |
* | "This request is already closed or decided." |
*
* @param {Review_Decide_ClosedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_decide_closed = /** @type {((inputs?: Review_Decide_ClosedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Decide_ClosedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_decide_closed(inputs)
	if (locale === "cs") return __cs.review_decide_closed(inputs)
	return __en.review_decide_closed(inputs)
});
/**
* | output |
* | --- |
* | "Your email confirmation has expired. Confirm your email again, then decide." |
*
* @param {Review_Decide_Code_ExpiredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_decide_code_expired = /** @type {((inputs?: Review_Decide_Code_ExpiredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Decide_Code_ExpiredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_decide_code_expired(inputs)
	if (locale === "cs") return __cs.review_decide_code_expired(inputs)
	return __en.review_decide_code_expired(inputs)
});
/**
* | output |
* | --- |
* | "This post can't be approved here: a team member has to confirm its settings in the app. You can still ask for changes or comment." |
*
* @param {Review_Decide_ConsentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_decide_consent = /** @type {((inputs?: Review_Decide_ConsentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Decide_ConsentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_decide_consent(inputs)
	if (locale === "cs") return __cs.review_decide_consent(inputs)
	return __en.review_decide_consent(inputs)
});
/**
* | output |
* | --- |
* | "Your decision wasn't saved. Try again." |
*
* @param {Review_Decide_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_decide_failed = /** @type {((inputs?: Review_Decide_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Decide_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_decide_failed(inputs)
	if (locale === "cs") return __cs.review_decide_failed(inputs)
	return __en.review_decide_failed(inputs)
});
/**
* | output |
* | --- |
* | "This link can no longer approve or reject." |
*
* @param {Review_Decide_LockedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_decide_locked = /** @type {((inputs?: Review_Decide_LockedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Decide_LockedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_decide_locked(inputs)
	if (locale === "cs") return __cs.review_decide_locked(inputs)
	return __en.review_decide_locked(inputs)
});
/**
* | output |
* | --- |
* | "Your decision wasn't saved: this link can no longer decide this request." |
*
* @param {Review_Decide_RefusedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_decide_refused = /** @type {((inputs?: Review_Decide_RefusedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Decide_RefusedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_decide_refused(inputs)
	if (locale === "cs") return __cs.review_decide_refused(inputs)
	return __en.review_decide_refused(inputs)
});
/**
* | output |
* | --- |
* | "You approved this post." |
*
* @param {Review_Decided_ApproveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_decided_approve = /** @type {((inputs?: Review_Decided_ApproveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Decided_ApproveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_decided_approve(inputs)
	if (locale === "cs") return __cs.review_decided_approve(inputs)
	return __en.review_decided_approve(inputs)
});
/**
* | output |
* | --- |
* | "You rejected this post." |
*
* @param {Review_Decided_RejectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_decided_reject = /** @type {((inputs?: Review_Decided_RejectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Decided_RejectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_decided_reject(inputs)
	if (locale === "cs") return __cs.review_decided_reject(inputs)
	return __en.review_decided_reject(inputs)
});
/**
* | output |
* | --- |
* | "You asked for changes to this post." |
*
* @param {Review_Decided_Request_ChangesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_decided_request_changes = /** @type {((inputs?: Review_Decided_Request_ChangesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Decided_Request_ChangesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_decided_request_changes(inputs)
	if (locale === "cs") return __cs.review_decided_request_changes(inputs)
	return __en.review_decided_request_changes(inputs)
});
/**
* | output |
* | --- |
* | "Saving…" |
*
* @param {Review_DecidingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_deciding = /** @type {((inputs?: Review_DecidingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_DecidingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_deciding(inputs)
	if (locale === "cs") return __cs.review_deciding(inputs)
	return __en.review_deciding(inputs)
});
/**
* | output |
* | --- |
* | "{time} after the part before" |
*
* @param {Review_DelayInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_delay = /** @type {((inputs: Review_DelayInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_DelayInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_delay(inputs)
	if (locale === "cs") return __cs.review_delay(inputs)
	return __en.review_delay(inputs)
});
/**
* | output |
* | --- |
* | "There are no posts left to review in this link." |
*
* @param {Review_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_empty = /** @type {((inputs?: Review_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_empty(inputs)
	if (locale === "cs") return __cs.review_empty(inputs)
	return __en.review_empty(inputs)
});
/**
* | output |
* | --- |
* | "First comment" |
*
* @param {Review_First_CommentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_first_comment = /** @type {((inputs?: Review_First_CommentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_First_CommentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_first_comment(inputs)
	if (locale === "cs") return __cs.review_first_comment(inputs)
	return __en.review_first_comment(inputs)
});
/**
* | output |
* | --- |
* | "Hello {name}, these posts are shared with you until {date}." |
*
* @param {Review_GreetingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_greeting = /** @type {((inputs: Review_GreetingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_GreetingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_greeting(inputs)
	if (locale === "cs") return __cs.review_greeting(inputs)
	return __en.review_greeting(inputs)
});
/**
* | output |
* | --- |
* | "This image can't be shown here." |
*
* @param {Review_Image_UnavailableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_image_unavailable = /** @type {((inputs?: Review_Image_UnavailableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Image_UnavailableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_image_unavailable(inputs)
	if (locale === "cs") return __cs.review_image_unavailable(inputs)
	return __en.review_image_unavailable(inputs)
});
/**
* | output |
* | --- |
* | "These posts are shared with you until {date}." |
*
* @param {Review_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_intro = /** @type {((inputs: Review_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_intro(inputs)
	if (locale === "cs") return __cs.review_intro(inputs)
	return __en.review_intro(inputs)
});
/**
* | output |
* | --- |
* | "Language" |
*
* @param {Review_LanguageInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_language = /** @type {((inputs?: Review_LanguageInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_LanguageInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_language(inputs)
	if (locale === "cs") return __cs.review_language(inputs)
	return __en.review_language(inputs)
});
/**
* | output |
* | --- |
* | "The posts couldn't be loaded." |
*
* @param {Review_Load_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_load_failed = /** @type {((inputs?: Review_Load_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Load_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_load_failed(inputs)
	if (locale === "cs") return __cs.review_load_failed(inputs)
	return __en.review_load_failed(inputs)
});
/**
* | output |
* | --- |
* | "Too many wrong codes: this link can no longer approve or reject. You can still read and comment." |
*
* @param {Review_LockedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_locked = /** @type {((inputs?: Review_LockedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_LockedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_locked(inputs)
	if (locale === "cs") return __cs.review_locked(inputs)
	return __en.review_locked(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "The team may move it by up to {count} minute without asking again." |
* | * | "The team may move it by up to {count} minutes without asking again." |
*
* @param {Review_May_MoveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_may_move = /** @type {((inputs: Review_May_MoveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_May_MoveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_may_move(inputs)
	if (locale === "cs") return __cs.review_may_move(inputs)
	return __en.review_may_move(inputs)
});
/**
* | output |
* | --- |
* | "This post goes to a network where a team member has to confirm the settings in the app, so it can't be approved here. You can still comment." |
*
* @param {Review_Needs_ConsentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_needs_consent = /** @type {((inputs?: Review_Needs_ConsentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Needs_ConsentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_needs_consent(inputs)
	if (locale === "cs") return __cs.review_needs_consent(inputs)
	return __en.review_needs_consent(inputs)
});
/**
* | output |
* | --- |
* | "No text" |
*
* @param {Review_No_TextInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_no_text = /** @type {((inputs?: Review_No_TextInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_No_TextInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_no_text(inputs)
	if (locale === "cs") return __cs.review_no_text(inputs)
	return __en.review_no_text(inputs)
});
/**
* | output |
* | --- |
* | "This request sets no publishing time. The team picks one after the approval." |
*
* @param {Review_No_Time_BoundInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_no_time_bound = /** @type {((inputs?: Review_No_Time_BoundInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_No_Time_BoundInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_no_time_bound(inputs)
	if (locale === "cs") return __cs.review_no_time_bound(inputs)
	return __en.review_no_time_bound(inputs)
});
/**
* | output |
* | --- |
* | "Note from the requester" |
*
* @param {Review_Note_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_note_title = /** @type {((inputs?: Review_Note_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Note_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_note_title(inputs)
	if (locale === "cs") return __cs.review_note_title(inputs)
	return __en.review_note_title(inputs)
});
/**
* | output |
* | --- |
* | "The link couldn't be opened right now. Check your connection and try again." |
*
* @param {Review_Open_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_open_failed = /** @type {((inputs?: Review_Open_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Open_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_open_failed(inputs)
	if (locale === "cs") return __cs.review_open_failed(inputs)
	return __en.review_open_failed(inputs)
});
/**
* | output |
* | --- |
* | "Opening your review link…" |
*
* @param {Review_OpeningInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_opening = /** @type {((inputs?: Review_OpeningInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_OpeningInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_opening(inputs)
	if (locale === "cs") return __cs.review_opening(inputs)
	return __en.review_opening(inputs)
});
/**
* | output |
* | --- |
* | "This channel isn't part of this approval." |
*
* @param {Review_Outside_ApprovalInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_outside_approval = /** @type {((inputs?: Review_Outside_ApprovalInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Outside_ApprovalInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_outside_approval(inputs)
	if (locale === "cs") return __cs.review_outside_approval(inputs)
	return __en.review_outside_approval(inputs)
});
/**
* | output |
* | --- |
* | "This post can't be approved or rejected through this link. Ask the person who sent it to you." |
*
* @param {Review_Policy_OffInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_policy_off = /** @type {((inputs?: Review_Policy_OffInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Policy_OffInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_policy_off(inputs)
	if (locale === "cs") return __cs.review_policy_off(inputs)
	return __en.review_policy_off(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} post" |
* | * | "{count} posts" |
*
* @param {Review_Post_CountInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_post_count = /** @type {((inputs: Review_Post_CountInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Post_CountInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_post_count(inputs)
	if (locale === "cs") return __cs.review_post_count(inputs)
	return __en.review_post_count(inputs)
});
/**
* | output |
* | --- |
* | "This page couldn't be refreshed, so it may be out of date." |
*
* @param {Review_Refresh_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_refresh_failed = /** @type {((inputs?: Review_Refresh_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Refresh_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_refresh_failed(inputs)
	if (locale === "cs") return __cs.review_refresh_failed(inputs)
	return __en.review_refresh_failed(inputs)
});
/**
* | output |
* | --- |
* | "Reject" |
*
* @param {Review_RejectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_reject = /** @type {((inputs?: Review_RejectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_RejectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_reject(inputs)
	if (locale === "cs") return __cs.review_reject(inputs)
	return __en.review_reject(inputs)
});
/**
* | output |
* | --- |
* | "Reply" |
*
* @param {Review_ReplyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_reply = /** @type {((inputs?: Review_ReplyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_ReplyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_reply(inputs)
	if (locale === "cs") return __cs.review_reply(inputs)
	return __en.review_reply(inputs)
});
/**
* | output |
* | --- |
* | "Ask for changes" |
*
* @param {Review_Request_ChangesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_request_changes = /** @type {((inputs?: Review_Request_ChangesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Request_ChangesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_request_changes(inputs)
	if (locale === "cs") return __cs.review_request_changes(inputs)
	return __en.review_request_changes(inputs)
});
/**
* | output |
* | --- |
* | "Try again" |
*
* @param {Review_RetryInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_retry = /** @type {((inputs?: Review_RetryInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_RetryInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_retry(inputs)
	if (locale === "cs") return __cs.review_retry(inputs)
	return __en.review_retry(inputs)
});
/**
* | output |
* | --- |
* | "Scheduled for {time}, {zone}" |
*
* @param {Review_ScheduledInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_scheduled = /** @type {((inputs: Review_ScheduledInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_ScheduledInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_scheduled(inputs)
	if (locale === "cs") return __cs.review_scheduled(inputs)
	return __en.review_scheduled(inputs)
});
/**
* | output |
* | --- |
* | "Email me a code" |
*
* @param {Review_Send_CodeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_send_code = /** @type {((inputs?: Review_Send_CodeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Send_CodeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_send_code(inputs)
	if (locale === "cs") return __cs.review_send_code(inputs)
	return __en.review_send_code(inputs)
});
/**
* | output |
* | --- |
* | "Sending…" |
*
* @param {Review_Sending_CodeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_sending_code = /** @type {((inputs?: Review_Sending_CodeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Sending_CodeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_sending_code(inputs)
	if (locale === "cs") return __cs.review_sending_code(inputs)
	return __en.review_sending_code(inputs)
});
/**
* | output |
* | --- |
* | "Posts for your review" |
*
* @param {Review_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_title = /** @type {((inputs?: Review_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_title(inputs)
	if (locale === "cs") return __cs.review_title(inputs)
	return __en.review_title(inputs)
});
/**
* | output |
* | --- |
* | "Not scheduled yet" |
*
* @param {Review_UnscheduledInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_unscheduled = /** @type {((inputs?: Review_UnscheduledInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_UnscheduledInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_unscheduled(inputs)
	if (locale === "cs") return __cs.review_unscheduled(inputs)
	return __en.review_unscheduled(inputs)
});
/**
* | output |
* | --- |
* | "Your approval also covers network settings, such as a title, that this page doesn't show. Ask the person who sent you this link about them." |
*
* @param {Review_Unseen_SettingsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_unseen_settings = /** @type {((inputs?: Review_Unseen_SettingsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Unseen_SettingsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_unseen_settings(inputs)
	if (locale === "cs") return __cs.review_unseen_settings(inputs)
	return __en.review_unseen_settings(inputs)
});
/**
* | output |
* | --- |
* | "Confirmed. You can approve or reject until {time}." |
*
* @param {Review_Verified_UntilInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_verified_until = /** @type {((inputs: Review_Verified_UntilInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Verified_UntilInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_verified_until(inputs)
	if (locale === "cs") return __cs.review_verified_until(inputs)
	return __en.review_verified_until(inputs)
});
/**
* | output |
* | --- |
* | "Confirm" |
*
* @param {Review_VerifyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_verify = /** @type {((inputs?: Review_VerifyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_VerifyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_verify(inputs)
	if (locale === "cs") return __cs.review_verify(inputs)
	return __en.review_verify(inputs)
});
/**
* | output |
* | --- |
* | "To approve or reject, we email a 6-digit code to the address this link was sent to. One code lets you decide for 12 hours." |
*
* @param {Review_Verify_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_verify_body = /** @type {((inputs?: Review_Verify_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Verify_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_verify_body(inputs)
	if (locale === "cs") return __cs.review_verify_body(inputs)
	return __en.review_verify_body(inputs)
});
/**
* | output |
* | --- |
* | "Confirm it's you" |
*
* @param {Review_Verify_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_verify_title = /** @type {((inputs?: Review_Verify_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Verify_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_verify_title(inputs)
	if (locale === "cs") return __cs.review_verify_title(inputs)
	return __en.review_verify_title(inputs)
});
/**
* | output |
* | --- |
* | "Confirm your email above to approve or reject." |
*
* @param {Review_Verify_To_DecideInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_verify_to_decide = /** @type {((inputs?: Review_Verify_To_DecideInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Verify_To_DecideInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_verify_to_decide(inputs)
	if (locale === "cs") return __cs.review_verify_to_decide(inputs)
	return __en.review_verify_to_decide(inputs)
});
/**
* | output |
* | --- |
* | "Confirming…" |
*
* @param {Review_VerifyingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_verifying = /** @type {((inputs?: Review_VerifyingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_VerifyingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_verifying(inputs)
	if (locale === "cs") return __cs.review_verifying(inputs)
	return __en.review_verifying(inputs)
});
/**
* | output |
* | --- |
* | "Video" |
*
* @param {Review_VideoInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_video = /** @type {((inputs?: Review_VideoInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_VideoInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_video(inputs)
	if (locale === "cs") return __cs.review_video(inputs)
	return __en.review_video(inputs)
});
/**
* | output |
* | --- |
* | "This video can't be played here." |
*
* @param {Review_Video_UnavailableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_video_unavailable = /** @type {((inputs?: Review_Video_UnavailableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Video_UnavailableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_video_unavailable(inputs)
	if (locale === "cs") return __cs.review_video_unavailable(inputs)
	return __en.review_video_unavailable(inputs)
});