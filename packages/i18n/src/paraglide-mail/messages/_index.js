import { getLocale, experimentalStaticLocale } from "../runtime.js"

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} App_Added_Notice_BodyInputs */
/** @typedef {{}} App_Added_Notice_ExpectedInputs */
/** @typedef {{}} App_Added_Notice_SubjectInputs */
/** @typedef {{}} App_Added_Notice_UnexpectedInputs */
/** @typedef {{}} App_Removed_Notice_BodyInputs */
/** @typedef {{}} App_Removed_Notice_ExpectedInputs */
/** @typedef {{}} App_Removed_Notice_SubjectInputs */
/** @typedef {{}} App_Removed_Notice_UnexpectedInputs */
/** @typedef {{}} Codes_Off_Notice_BodyInputs */
/** @typedef {{}} Codes_Off_Notice_ExpectedInputs */
/** @typedef {{}} Codes_Off_Notice_SubjectInputs */
/** @typedef {{}} Codes_Off_Notice_UnexpectedInputs */
/** @typedef {{}} Codes_Renewed_Notice_BodyInputs */
/** @typedef {{}} Codes_Renewed_Notice_ExpectedInputs */
/** @typedef {{}} Codes_Renewed_Notice_SubjectInputs */
/** @typedef {{}} Codes_Renewed_Notice_UnexpectedInputs */
/** @typedef {{ workspace: NonNullable<unknown>, date: NonNullable<unknown> }} Deletion_Requested_BodyInputs */
/** @typedef {{}} Deletion_Requested_ClosedInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Deletion_Requested_SubjectInputs */
/** @typedef {{ url: NonNullable<unknown> }} Deletion_Requested_UndoInputs */
/** @typedef {{}} Deletion_Requested_UnexpectedInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Email_FooterInputs */
/** @typedef {{ url: NonNullable<unknown> }} Email_ManageInputs */
/** @typedef {{ url: NonNullable<unknown> }} Email_OpenInputs */
/** @typedef {{ excerpt: NonNullable<unknown> }} Email_PostInputs */
/** @typedef {{ url: NonNullable<unknown> }} Email_VideoInputs */
/** @typedef {{ url: NonNullable<unknown> }} Email_Video_OnlyInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Export_Gone_BodyInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Export_Gone_SubjectInputs */
/** @typedef {{ url: NonNullable<unknown> }} Export_Gone_UnexpectedInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Export_Ready_BodyInputs */
/** @typedef {{}} Export_Ready_ExpiryInputs */
/** @typedef {{ url: NonNullable<unknown> }} Export_Ready_OpenInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Export_Ready_SubjectInputs */
/** @typedef {{}} Export_Ready_UnexpectedInputs */
/** @typedef {{}} Factor_Added_Notice_BodyInputs */
/** @typedef {{}} Factor_Added_Notice_ExpectedInputs */
/** @typedef {{}} Factor_Added_Notice_SubjectInputs */
/** @typedef {{}} Factor_Added_Notice_UnexpectedInputs */
/** @typedef {{}} Factor_Cleared_Notice_BodyInputs */
/** @typedef {{}} Factor_Cleared_Notice_ExpectedInputs */
/** @typedef {{}} Factor_Cleared_Notice_SubjectInputs */
/** @typedef {{}} Factor_Cleared_Notice_UnexpectedInputs */
/** @typedef {{}} Factor_Removed_Notice_BodyInputs */
/** @typedef {{}} Factor_Removed_Notice_ExpectedInputs */
/** @typedef {{}} Factor_Removed_Notice_SubjectInputs */
/** @typedef {{}} Factor_Removed_Notice_UnexpectedInputs */
/** @typedef {{}} Factor_Replaced_Notice_BodyInputs */
/** @typedef {{}} Factor_Replaced_Notice_ExpectedInputs */
/** @typedef {{}} Factor_Replaced_Notice_SubjectInputs */
/** @typedef {{}} Factor_Replaced_Notice_UnexpectedInputs */
/** @typedef {{}} First_Passkey_Notice_BodyInputs */
/** @typedef {{}} First_Passkey_Notice_ExpectedInputs */
/** @typedef {{}} First_Passkey_Notice_UnexpectedInputs */
/** @typedef {{}} First_Password_AgainInputs */
/** @typedef {{}} First_Password_BodyInputs */
/** @typedef {{}} First_Password_ExpiryInputs */
/** @typedef {{ url: NonNullable<unknown> }} First_Password_OpenInputs */
/** @typedef {{}} First_Password_PrivateInputs */
/** @typedef {{}} First_Password_SubjectInputs */
/** @typedef {{}} Last_Passkey_Removed_Notice_BodyInputs */
/** @typedef {{}} Last_Passkey_Removed_Notice_ExpectedInputs */
/** @typedef {{}} Last_Passkey_Removed_Notice_SubjectInputs */
/** @typedef {{}} Last_Passkey_Removed_Notice_UnexpectedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Meta_Status_CompletedInputs */
/** @typedef {{}} Meta_Status_KeptInputs */
/** @typedef {{}} Meta_Status_NoneInputs */
/** @typedef {{}} Meta_Status_ReceivedInputs */
/** @typedef {{}} Meta_Status_UnknownInputs */
/** @typedef {{}} Passkey_Added_Notice_BodyInputs */
/** @typedef {{}} Passkey_Added_Notice_ExpectedInputs */
/** @typedef {{}} Passkey_Added_Notice_SubjectInputs */
/** @typedef {{}} Passkey_Added_Notice_UnexpectedInputs */
/** @typedef {{}} Passkey_Removed_Notice_BodyInputs */
/** @typedef {{}} Passkey_Removed_Notice_ExpectedInputs */
/** @typedef {{}} Passkey_Removed_Notice_SubjectInputs */
/** @typedef {{}} Passkey_Removed_Notice_UnexpectedInputs */
/** @typedef {{}} Password_Notice_BodyInputs */
/** @typedef {{}} Password_Notice_ExpectedInputs */
/** @typedef {{}} Password_Notice_SubjectInputs */
/** @typedef {{}} Password_Notice_UnexpectedInputs */
/** @typedef {{ code: NonNullable<unknown> }} Review_Code_BodyInputs */
/** @typedef {{}} Review_Code_ExpiryInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Review_Code_SubjectInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Review_Invite_BodyInputs */
/** @typedef {{ url: NonNullable<unknown> }} Review_Invite_OpenInputs */
/** @typedef {{}} Review_Invite_PrivateInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Review_Invite_SubjectInputs */
/** @typedef {{}} Setup_Link_BodyInputs */
/** @typedef {{}} Setup_Link_ExpiryInputs */
/** @typedef {{ url: NonNullable<unknown> }} Setup_Link_OpenInputs */
/** @typedef {{}} Setup_Link_SubjectInputs */
/** @typedef {{}} Setup_Link_UnexpectedInputs */
/** @typedef {{}} Wrong_Codes_Notice_BodyInputs */
/** @typedef {{}} Wrong_Codes_Notice_ExpectedInputs */
/** @typedef {{}} Wrong_Codes_Notice_SubjectInputs */
/** @typedef {{}} Wrong_Codes_Notice_UnexpectedInputs */
import * as __en from "./en.js"
import * as __sk from "./sk.js"
import * as __cs from "./cs.js"
/**
* | output |
* | --- |
* | "You can now also sign in to your Kronaut account with your password and a code from an authenticator app. Your recovery codes stay the same." |
*
* @param {App_Added_Notice_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const app_added_notice_body = /** @type {((inputs?: App_Added_Notice_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<App_Added_Notice_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.app_added_notice_body(inputs)
	if (locale === "cs") return __cs.app_added_notice_body(inputs)
	return __en.app_added_notice_body(inputs)
});
/**
* | output |
* | --- |
* | "If you did this, you don't need to do anything." |
*
* @param {App_Added_Notice_ExpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const app_added_notice_expected = /** @type {((inputs?: App_Added_Notice_ExpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<App_Added_Notice_ExpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.app_added_notice_expected(inputs)
	if (locale === "cs") return __cs.app_added_notice_expected(inputs)
	return __en.app_added_notice_expected(inputs)
});
/**
* | output |
* | --- |
* | "An authenticator app was added to your Kronaut account" |
*
* @param {App_Added_Notice_SubjectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const app_added_notice_subject = /** @type {((inputs?: App_Added_Notice_SubjectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<App_Added_Notice_SubjectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.app_added_notice_subject(inputs)
	if (locale === "cs") return __cs.app_added_notice_subject(inputs)
	return __en.app_added_notice_subject(inputs)
});
/**
* | output |
* | --- |
* | "If it wasn't you, someone else can get into your account. Tell the person who runs this Kronaut right away." |
*
* @param {App_Added_Notice_UnexpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const app_added_notice_unexpected = /** @type {((inputs?: App_Added_Notice_UnexpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<App_Added_Notice_UnexpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.app_added_notice_unexpected(inputs)
	if (locale === "cs") return __cs.app_added_notice_unexpected(inputs)
	return __en.app_added_notice_unexpected(inputs)
});
/**
* | output |
* | --- |
* | "Codes from the authenticator app no longer sign in to your Kronaut account. Your old recovery codes no longer work: Kronaut showed new ones after the change...." |
*
* @param {App_Removed_Notice_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const app_removed_notice_body = /** @type {((inputs?: App_Removed_Notice_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<App_Removed_Notice_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.app_removed_notice_body(inputs)
	if (locale === "cs") return __cs.app_removed_notice_body(inputs)
	return __en.app_removed_notice_body(inputs)
});
/**
* | output |
* | --- |
* | "If you did this, keep the new recovery codes in a safe place." |
*
* @param {App_Removed_Notice_ExpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const app_removed_notice_expected = /** @type {((inputs?: App_Removed_Notice_ExpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<App_Removed_Notice_ExpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.app_removed_notice_expected(inputs)
	if (locale === "cs") return __cs.app_removed_notice_expected(inputs)
	return __en.app_removed_notice_expected(inputs)
});
/**
* | output |
* | --- |
* | "The authenticator app was removed from your Kronaut account" |
*
* @param {App_Removed_Notice_SubjectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const app_removed_notice_subject = /** @type {((inputs?: App_Removed_Notice_SubjectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<App_Removed_Notice_SubjectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.app_removed_notice_subject(inputs)
	if (locale === "cs") return __cs.app_removed_notice_subject(inputs)
	return __en.app_removed_notice_subject(inputs)
});
/**
* | output |
* | --- |
* | "If it wasn't you, change your password right away and tell the person who runs this Kronaut." |
*
* @param {App_Removed_Notice_UnexpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const app_removed_notice_unexpected = /** @type {((inputs?: App_Removed_Notice_UnexpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<App_Removed_Notice_UnexpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.app_removed_notice_unexpected(inputs)
	if (locale === "cs") return __cs.app_removed_notice_unexpected(inputs)
	return __en.app_removed_notice_unexpected(inputs)
});
/**
* | output |
* | --- |
* | "After 100 wrong codes in a row, Kronaut switched off that kind of sign-in code for your account." |
*
* @param {Codes_Off_Notice_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const codes_off_notice_body = /** @type {((inputs?: Codes_Off_Notice_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Codes_Off_Notice_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.codes_off_notice_body(inputs)
	if (locale === "cs") return __cs.codes_off_notice_body(inputs)
	return __en.codes_off_notice_body(inputs)
});
/**
* | output |
* | --- |
* | "To switch it back on, sign in another way: with a passkey, or with the other kind of code (from your authenticator app or a recovery code). If nothing works,..." |
*
* @param {Codes_Off_Notice_ExpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const codes_off_notice_expected = /** @type {((inputs?: Codes_Off_Notice_ExpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Codes_Off_Notice_ExpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.codes_off_notice_expected(inputs)
	if (locale === "cs") return __cs.codes_off_notice_expected(inputs)
	return __en.codes_off_notice_expected(inputs)
});
/**
* | output |
* | --- |
* | "Sign-in codes were switched off on your Kronaut account" |
*
* @param {Codes_Off_Notice_SubjectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const codes_off_notice_subject = /** @type {((inputs?: Codes_Off_Notice_SubjectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Codes_Off_Notice_SubjectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.codes_off_notice_subject(inputs)
	if (locale === "cs") return __cs.codes_off_notice_subject(inputs)
	return __en.codes_off_notice_subject(inputs)
});
/**
* | output |
* | --- |
* | "If it wasn't you, someone knows your password. Sign in another way first, then change your password in your account settings. If you can't sign in, ask the p..." |
*
* @param {Codes_Off_Notice_UnexpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const codes_off_notice_unexpected = /** @type {((inputs?: Codes_Off_Notice_UnexpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Codes_Off_Notice_UnexpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.codes_off_notice_unexpected(inputs)
	if (locale === "cs") return __cs.codes_off_notice_unexpected(inputs)
	return __en.codes_off_notice_unexpected(inputs)
});
/**
* | output |
* | --- |
* | "New recovery codes were made for your Kronaut account. The old ones no longer work." |
*
* @param {Codes_Renewed_Notice_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const codes_renewed_notice_body = /** @type {((inputs?: Codes_Renewed_Notice_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Codes_Renewed_Notice_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.codes_renewed_notice_body(inputs)
	if (locale === "cs") return __cs.codes_renewed_notice_body(inputs)
	return __en.codes_renewed_notice_body(inputs)
});
/**
* | output |
* | --- |
* | "If you did this, keep the new codes in a safe place." |
*
* @param {Codes_Renewed_Notice_ExpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const codes_renewed_notice_expected = /** @type {((inputs?: Codes_Renewed_Notice_ExpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Codes_Renewed_Notice_ExpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.codes_renewed_notice_expected(inputs)
	if (locale === "cs") return __cs.codes_renewed_notice_expected(inputs)
	return __en.codes_renewed_notice_expected(inputs)
});
/**
* | output |
* | --- |
* | "New recovery codes for your Kronaut account" |
*
* @param {Codes_Renewed_Notice_SubjectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const codes_renewed_notice_subject = /** @type {((inputs?: Codes_Renewed_Notice_SubjectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Codes_Renewed_Notice_SubjectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.codes_renewed_notice_subject(inputs)
	if (locale === "cs") return __cs.codes_renewed_notice_subject(inputs)
	return __en.codes_renewed_notice_subject(inputs)
});
/**
* | output |
* | --- |
* | "If it wasn't you, someone else can get into your account. Change your password right away and tell the person who runs this Kronaut." |
*
* @param {Codes_Renewed_Notice_UnexpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const codes_renewed_notice_unexpected = /** @type {((inputs?: Codes_Renewed_Notice_UnexpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Codes_Renewed_Notice_UnexpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.codes_renewed_notice_unexpected(inputs)
	if (locale === "cs") return __cs.codes_renewed_notice_unexpected(inputs)
	return __en.codes_renewed_notice_unexpected(inputs)
});
/**
* | output |
* | --- |
* | "An owner asked to delete the {workspace} workspace. Kronaut removes it for good after {date}, with its posts, media, channels and members." |
*
* @param {Deletion_Requested_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletion_requested_body = /** @type {((inputs: Deletion_Requested_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletion_Requested_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletion_requested_body(inputs)
	if (locale === "cs") return __cs.deletion_requested_body(inputs)
	return __en.deletion_requested_body(inputs)
});
/**
* | output |
* | --- |
* | "Until then the workspace is closed: nobody can open it, and nothing more is published from it. Posts that are already on the networks stay there." |
*
* @param {Deletion_Requested_ClosedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletion_requested_closed = /** @type {((inputs?: Deletion_Requested_ClosedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletion_Requested_ClosedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletion_requested_closed(inputs)
	if (locale === "cs") return __cs.deletion_requested_closed(inputs)
	return __en.deletion_requested_closed(inputs)
});
/**
* | output |
* | --- |
* | "{workspace} will be deleted" |
*
* @param {Deletion_Requested_SubjectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletion_requested_subject = /** @type {((inputs: Deletion_Requested_SubjectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletion_Requested_SubjectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletion_requested_subject(inputs)
	if (locale === "cs") return __cs.deletion_requested_subject(inputs)
	return __en.deletion_requested_subject(inputs)
});
/**
* | output |
* | --- |
* | "Any owner can undo the deletion until that time. Sign in and choose \"Undo deletion\": {url}" |
*
* @param {Deletion_Requested_UndoInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletion_requested_undo = /** @type {((inputs: Deletion_Requested_UndoInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletion_Requested_UndoInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletion_requested_undo(inputs)
	if (locale === "cs") return __cs.deletion_requested_undo(inputs)
	return __en.deletion_requested_undo(inputs)
});
/**
* | output |
* | --- |
* | "Every owner gets this email, and it is the last one about this workspace." |
*
* @param {Deletion_Requested_UnexpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletion_requested_unexpected = /** @type {((inputs?: Deletion_Requested_UnexpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletion_Requested_UnexpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletion_requested_unexpected(inputs)
	if (locale === "cs") return __cs.deletion_requested_unexpected(inputs)
	return __en.deletion_requested_unexpected(inputs)
});
/**
* | output |
* | --- |
* | "You're getting this email because you belong to the {workspace} workspace in Kronaut." |
*
* @param {Email_FooterInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const email_footer = /** @type {((inputs: Email_FooterInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Email_FooterInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.email_footer(inputs)
	if (locale === "cs") return __cs.email_footer(inputs)
	return __en.email_footer(inputs)
});
/**
* | output |
* | --- |
* | "Choose which emails you get: {url}" |
*
* @param {Email_ManageInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const email_manage = /** @type {((inputs: Email_ManageInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Email_ManageInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.email_manage(inputs)
	if (locale === "cs") return __cs.email_manage(inputs)
	return __en.email_manage(inputs)
});
/**
* | output |
* | --- |
* | "Open it in Kronaut: {url}" |
*
* @param {Email_OpenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const email_open = /** @type {((inputs: Email_OpenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Email_OpenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.email_open(inputs)
	if (locale === "cs") return __cs.email_open(inputs)
	return __en.email_open(inputs)
});
/**
* | output |
* | --- |
* | "Post: {excerpt}" |
*
* @param {Email_PostInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const email_post = /** @type {((inputs: Email_PostInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Email_PostInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.email_post(inputs)
	if (locale === "cs") return __cs.email_post(inputs)
	return __en.email_post(inputs)
});
/**
* | output |
* | --- |
* | "Look at the video. If its cover is missing, you can set it there by hand: {url}" |
*
* @param {Email_VideoInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const email_video = /** @type {((inputs: Email_VideoInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Email_VideoInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.email_video(inputs)
	if (locale === "cs") return __cs.email_video(inputs)
	return __en.email_video(inputs)
});
/**
* | output |
* | --- |
* | "Open the video: {url}" |
*
* @param {Email_Video_OnlyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const email_video_only = /** @type {((inputs: Email_Video_OnlyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Email_Video_OnlyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.email_video_only(inputs)
	if (locale === "cs") return __cs.email_video_only(inputs)
	return __en.email_video_only(inputs)
});
/**
* | output |
* | --- |
* | "An owner made a copy of the data and media of the {workspace} workspace. The file has since been deleted, but it may have been downloaded before that." |
*
* @param {Export_Gone_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const export_gone_body = /** @type {((inputs: Export_Gone_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Export_Gone_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.export_gone_body(inputs)
	if (locale === "cs") return __cs.export_gone_body(inputs)
	return __en.export_gone_body(inputs)
});
/**
* | output |
* | --- |
* | "An export of {workspace} was made" |
*
* @param {Export_Gone_SubjectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const export_gone_subject = /** @type {((inputs: Export_Gone_SubjectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Export_Gone_SubjectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.export_gone_subject(inputs)
	if (locale === "cs") return __cs.export_gone_subject(inputs)
	return __en.export_gone_subject(inputs)
});
/**
* | output |
* | --- |
* | "Every owner gets this email. If you don't know who asked for the export, see it here: {url}" |
*
* @param {Export_Gone_UnexpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const export_gone_unexpected = /** @type {((inputs: Export_Gone_UnexpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Export_Gone_UnexpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.export_gone_unexpected(inputs)
	if (locale === "cs") return __cs.export_gone_unexpected(inputs)
	return __en.export_gone_unexpected(inputs)
});
/**
* | output |
* | --- |
* | "A copy of the data and media of the {workspace} workspace is ready to download." |
*
* @param {Export_Ready_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const export_ready_body = /** @type {((inputs: Export_Ready_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Export_Ready_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.export_ready_body(inputs)
	if (locale === "cs") return __cs.export_ready_body(inputs)
	return __en.export_ready_body(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut deletes the file 3 days after it was made, or earlier: when a newer export is ready, or when data in it has to be deleted. Only owners of the workspa..." |
*
* @param {Export_Ready_ExpiryInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const export_ready_expiry = /** @type {((inputs?: Export_Ready_ExpiryInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Export_Ready_ExpiryInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.export_ready_expiry(inputs)
	if (locale === "cs") return __cs.export_ready_expiry(inputs)
	return __en.export_ready_expiry(inputs)
});
/**
* | output |
* | --- |
* | "Download it in Kronaut: {url}" |
*
* @param {Export_Ready_OpenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const export_ready_open = /** @type {((inputs: Export_Ready_OpenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Export_Ready_OpenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.export_ready_open(inputs)
	if (locale === "cs") return __cs.export_ready_open(inputs)
	return __en.export_ready_open(inputs)
});
/**
* | output |
* | --- |
* | "The export of {workspace} is ready" |
*
* @param {Export_Ready_SubjectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const export_ready_subject = /** @type {((inputs: Export_Ready_SubjectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Export_Ready_SubjectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.export_ready_subject(inputs)
	if (locale === "cs") return __cs.export_ready_subject(inputs)
	return __en.export_ready_subject(inputs)
});
/**
* | output |
* | --- |
* | "Every owner gets this email. If you don't know who asked for the export, open that page: it names them, and you can delete the file there." |
*
* @param {Export_Ready_UnexpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const export_ready_unexpected = /** @type {((inputs?: Export_Ready_UnexpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Export_Ready_UnexpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.export_ready_unexpected(inputs)
	if (locale === "cs") return __cs.export_ready_unexpected(inputs)
	return __en.export_ready_unexpected(inputs)
});
/**
* | output |
* | --- |
* | "Signing in to your Kronaut account now needs a code from an authenticator app. Your other sessions were signed out." |
*
* @param {Factor_Added_Notice_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_added_notice_body = /** @type {((inputs?: Factor_Added_Notice_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Added_Notice_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_added_notice_body(inputs)
	if (locale === "cs") return __cs.factor_added_notice_body(inputs)
	return __en.factor_added_notice_body(inputs)
});
/**
* | output |
* | --- |
* | "If you did this, keep your recovery codes in a safe place. You need one if you lose your phone." |
*
* @param {Factor_Added_Notice_ExpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_added_notice_expected = /** @type {((inputs?: Factor_Added_Notice_ExpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Added_Notice_ExpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_added_notice_expected(inputs)
	if (locale === "cs") return __cs.factor_added_notice_expected(inputs)
	return __en.factor_added_notice_expected(inputs)
});
/**
* | output |
* | --- |
* | "An authenticator app was added to your Kronaut account" |
*
* @param {Factor_Added_Notice_SubjectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_added_notice_subject = /** @type {((inputs?: Factor_Added_Notice_SubjectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Added_Notice_SubjectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_added_notice_subject(inputs)
	if (locale === "cs") return __cs.factor_added_notice_subject(inputs)
	return __en.factor_added_notice_subject(inputs)
});
/**
* | output |
* | --- |
* | "If it wasn't you, someone else controls your sign-in. Tell the person who runs this Kronaut right away." |
*
* @param {Factor_Added_Notice_UnexpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_added_notice_unexpected = /** @type {((inputs?: Factor_Added_Notice_UnexpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Added_Notice_UnexpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_added_notice_unexpected(inputs)
	if (locale === "cs") return __cs.factor_added_notice_unexpected(inputs)
	return __en.factor_added_notice_unexpected(inputs)
});
/**
* | output |
* | --- |
* | "The person who runs this Kronaut removed every second step of your account (passkeys, authenticator app and recovery codes) and signed you out on every devic..." |
*
* @param {Factor_Cleared_Notice_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_cleared_notice_body = /** @type {((inputs?: Factor_Cleared_Notice_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Cleared_Notice_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_cleared_notice_body(inputs)
	if (locale === "cs") return __cs.factor_cleared_notice_body(inputs)
	return __en.factor_cleared_notice_body(inputs)
});
/**
* | output |
* | --- |
* | "If you asked for this, sign in with your password." |
*
* @param {Factor_Cleared_Notice_ExpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_cleared_notice_expected = /** @type {((inputs?: Factor_Cleared_Notice_ExpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Cleared_Notice_ExpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_cleared_notice_expected(inputs)
	if (locale === "cs") return __cs.factor_cleared_notice_expected(inputs)
	return __en.factor_cleared_notice_expected(inputs)
});
/**
* | output |
* | --- |
* | "The second step of your Kronaut sign-in was removed" |
*
* @param {Factor_Cleared_Notice_SubjectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_cleared_notice_subject = /** @type {((inputs?: Factor_Cleared_Notice_SubjectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Cleared_Notice_SubjectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_cleared_notice_subject(inputs)
	if (locale === "cs") return __cs.factor_cleared_notice_subject(inputs)
	return __en.factor_cleared_notice_subject(inputs)
});
/**
* | output |
* | --- |
* | "If you didn't ask for this, tell the person who runs this Kronaut right away." |
*
* @param {Factor_Cleared_Notice_UnexpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_cleared_notice_unexpected = /** @type {((inputs?: Factor_Cleared_Notice_UnexpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Cleared_Notice_UnexpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_cleared_notice_unexpected(inputs)
	if (locale === "cs") return __cs.factor_cleared_notice_unexpected(inputs)
	return __en.factor_cleared_notice_unexpected(inputs)
});
/**
* | output |
* | --- |
* | "The authenticator app and the recovery codes of your Kronaut account were removed. Your password alone now opens your account. Your other sessions were signe..." |
*
* @param {Factor_Removed_Notice_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_removed_notice_body = /** @type {((inputs?: Factor_Removed_Notice_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Removed_Notice_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_removed_notice_body(inputs)
	if (locale === "cs") return __cs.factor_removed_notice_body(inputs)
	return __en.factor_removed_notice_body(inputs)
});
/**
* | output |
* | --- |
* | "If you did this, you don't need to do anything." |
*
* @param {Factor_Removed_Notice_ExpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_removed_notice_expected = /** @type {((inputs?: Factor_Removed_Notice_ExpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Removed_Notice_ExpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_removed_notice_expected(inputs)
	if (locale === "cs") return __cs.factor_removed_notice_expected(inputs)
	return __en.factor_removed_notice_expected(inputs)
});
/**
* | output |
* | --- |
* | "The authenticator app was removed from your Kronaut account" |
*
* @param {Factor_Removed_Notice_SubjectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_removed_notice_subject = /** @type {((inputs?: Factor_Removed_Notice_SubjectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Removed_Notice_SubjectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_removed_notice_subject(inputs)
	if (locale === "cs") return __cs.factor_removed_notice_subject(inputs)
	return __en.factor_removed_notice_subject(inputs)
});
/**
* | output |
* | --- |
* | "If it wasn't you, change your password right away and tell the person who runs this Kronaut." |
*
* @param {Factor_Removed_Notice_UnexpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_removed_notice_unexpected = /** @type {((inputs?: Factor_Removed_Notice_UnexpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Removed_Notice_UnexpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_removed_notice_unexpected(inputs)
	if (locale === "cs") return __cs.factor_removed_notice_unexpected(inputs)
	return __en.factor_removed_notice_unexpected(inputs)
});
/**
* | output |
* | --- |
* | "The authenticator app of your Kronaut account was replaced. The old app and the old recovery codes no longer work, and your other sessions were signed out." |
*
* @param {Factor_Replaced_Notice_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_replaced_notice_body = /** @type {((inputs?: Factor_Replaced_Notice_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Replaced_Notice_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_replaced_notice_body(inputs)
	if (locale === "cs") return __cs.factor_replaced_notice_body(inputs)
	return __en.factor_replaced_notice_body(inputs)
});
/**
* | output |
* | --- |
* | "If you did this, keep your new recovery codes in a safe place." |
*
* @param {Factor_Replaced_Notice_ExpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_replaced_notice_expected = /** @type {((inputs?: Factor_Replaced_Notice_ExpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Replaced_Notice_ExpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_replaced_notice_expected(inputs)
	if (locale === "cs") return __cs.factor_replaced_notice_expected(inputs)
	return __en.factor_replaced_notice_expected(inputs)
});
/**
* | output |
* | --- |
* | "The authenticator app on your Kronaut account was replaced" |
*
* @param {Factor_Replaced_Notice_SubjectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_replaced_notice_subject = /** @type {((inputs?: Factor_Replaced_Notice_SubjectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Replaced_Notice_SubjectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_replaced_notice_subject(inputs)
	if (locale === "cs") return __cs.factor_replaced_notice_subject(inputs)
	return __en.factor_replaced_notice_subject(inputs)
});
/**
* | output |
* | --- |
* | "If it wasn't you, someone else controls your sign-in. Tell the person who runs this Kronaut right away." |
*
* @param {Factor_Replaced_Notice_UnexpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_replaced_notice_unexpected = /** @type {((inputs?: Factor_Replaced_Notice_UnexpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Replaced_Notice_UnexpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_replaced_notice_unexpected(inputs)
	if (locale === "cs") return __cs.factor_replaced_notice_unexpected(inputs)
	return __en.factor_replaced_notice_unexpected(inputs)
});
/**
* | output |
* | --- |
* | "Your Kronaut account now has a passkey. It signs you in without your password, and your password alone no longer opens the account. Your other sessions were ..." |
*
* @param {First_Passkey_Notice_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const first_passkey_notice_body = /** @type {((inputs?: First_Passkey_Notice_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<First_Passkey_Notice_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.first_passkey_notice_body(inputs)
	if (locale === "cs") return __cs.first_passkey_notice_body(inputs)
	return __en.first_passkey_notice_body(inputs)
});
/**
* | output |
* | --- |
* | "If you did this, keep your recovery codes in a safe place. You need one if you lose the device with your passkey." |
*
* @param {First_Passkey_Notice_ExpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const first_passkey_notice_expected = /** @type {((inputs?: First_Passkey_Notice_ExpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<First_Passkey_Notice_ExpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.first_passkey_notice_expected(inputs)
	if (locale === "cs") return __cs.first_passkey_notice_expected(inputs)
	return __en.first_passkey_notice_expected(inputs)
});
/**
* | output |
* | --- |
* | "If it wasn't you, someone else controls your sign-in. Tell the person who runs this Kronaut right away." |
*
* @param {First_Passkey_Notice_UnexpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const first_passkey_notice_unexpected = /** @type {((inputs?: First_Passkey_Notice_UnexpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<First_Passkey_Notice_UnexpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.first_passkey_notice_unexpected(inputs)
	if (locale === "cs") return __cs.first_passkey_notice_unexpected(inputs)
	return __en.first_passkey_notice_unexpected(inputs)
});
/**
* | output |
* | --- |
* | "If a page asks you to sign in or enter a code before you see Kronaut, do that first, then open the link from this email again." |
*
* @param {First_Password_AgainInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const first_password_again = /** @type {((inputs?: First_Password_AgainInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<First_Password_AgainInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.first_password_again(inputs)
	if (locale === "cs") return __cs.first_password_again(inputs)
	return __en.first_password_again(inputs)
});
/**
* | output |
* | --- |
* | "An account was made for you in Kronaut, where you plan and publish social media posts." |
*
* @param {First_Password_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const first_password_body = /** @type {((inputs?: First_Password_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<First_Password_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.first_password_body(inputs)
	if (locale === "cs") return __cs.first_password_body(inputs)
	return __en.first_password_body(inputs)
});
/**
* | output |
* | --- |
* | "The link works once, for 3 days. If it no longer works, ask the person who runs this Kronaut for a new one." |
*
* @param {First_Password_ExpiryInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const first_password_expiry = /** @type {((inputs?: First_Password_ExpiryInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<First_Password_ExpiryInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.first_password_expiry(inputs)
	if (locale === "cs") return __cs.first_password_expiry(inputs)
	return __en.first_password_expiry(inputs)
});
/**
* | output |
* | --- |
* | "Open this link and choose your password: {url}" |
*
* @param {First_Password_OpenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const first_password_open = /** @type {((inputs: First_Password_OpenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<First_Password_OpenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.first_password_open(inputs)
	if (locale === "cs") return __cs.first_password_open(inputs)
	return __en.first_password_open(inputs)
});
/**
* | output |
* | --- |
* | "Don't forward this email: anyone with the link can choose the password. If you didn't expect it, ignore it." |
*
* @param {First_Password_PrivateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const first_password_private = /** @type {((inputs?: First_Password_PrivateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<First_Password_PrivateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.first_password_private(inputs)
	if (locale === "cs") return __cs.first_password_private(inputs)
	return __en.first_password_private(inputs)
});
/**
* | output |
* | --- |
* | "Set your password for Kronaut" |
*
* @param {First_Password_SubjectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const first_password_subject = /** @type {((inputs?: First_Password_SubjectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<First_Password_SubjectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.first_password_subject(inputs)
	if (locale === "cs") return __cs.first_password_subject(inputs)
	return __en.first_password_subject(inputs)
});
/**
* | output |
* | --- |
* | "The last passkey and the recovery codes of your Kronaut account were removed. Your password alone now opens your account. Your other sessions were signed out." |
*
* @param {Last_Passkey_Removed_Notice_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const last_passkey_removed_notice_body = /** @type {((inputs?: Last_Passkey_Removed_Notice_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Last_Passkey_Removed_Notice_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.last_passkey_removed_notice_body(inputs)
	if (locale === "cs") return __cs.last_passkey_removed_notice_body(inputs)
	return __en.last_passkey_removed_notice_body(inputs)
});
/**
* | output |
* | --- |
* | "If you did this, delete the passkey in your password manager or on your security key too." |
*
* @param {Last_Passkey_Removed_Notice_ExpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const last_passkey_removed_notice_expected = /** @type {((inputs?: Last_Passkey_Removed_Notice_ExpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Last_Passkey_Removed_Notice_ExpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.last_passkey_removed_notice_expected(inputs)
	if (locale === "cs") return __cs.last_passkey_removed_notice_expected(inputs)
	return __en.last_passkey_removed_notice_expected(inputs)
});
/**
* | output |
* | --- |
* | "The last passkey was removed from your Kronaut account" |
*
* @param {Last_Passkey_Removed_Notice_SubjectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const last_passkey_removed_notice_subject = /** @type {((inputs?: Last_Passkey_Removed_Notice_SubjectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Last_Passkey_Removed_Notice_SubjectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.last_passkey_removed_notice_subject(inputs)
	if (locale === "cs") return __cs.last_passkey_removed_notice_subject(inputs)
	return __en.last_passkey_removed_notice_subject(inputs)
});
/**
* | output |
* | --- |
* | "If it wasn't you, change your password right away and tell the person who runs this Kronaut." |
*
* @param {Last_Passkey_Removed_Notice_UnexpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const last_passkey_removed_notice_unexpected = /** @type {((inputs?: Last_Passkey_Removed_Notice_UnexpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Last_Passkey_Removed_Notice_UnexpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.last_passkey_removed_notice_unexpected(inputs)
	if (locale === "cs") return __cs.last_passkey_removed_notice_unexpected(inputs)
	return __en.last_passkey_removed_notice_unexpected(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "Done. Kronaut deleted the data of {count} channel." |
* | * | "Done. Kronaut deleted the data of {count} channels." |
*
* @param {Meta_Status_CompletedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const meta_status_completed = /** @type {((inputs: Meta_Status_CompletedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Meta_Status_CompletedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.meta_status_completed(inputs)
	if (locale === "cs") return __cs.meta_status_completed(inputs)
	return __en.meta_status_completed(inputs)
});
/**
* | output |
* | --- |
* | "The posts made in Kronaut stay, because they belong to the workspace where they were written. Meta's IDs of the account and of its posts stay too: Kronaut ne..." |
*
* @param {Meta_Status_KeptInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const meta_status_kept = /** @type {((inputs?: Meta_Status_KeptInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Meta_Status_KeptInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.meta_status_kept(inputs)
	if (locale === "cs") return __cs.meta_status_kept(inputs)
	return __en.meta_status_kept(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut found no channel linked to this Meta account. A channel connected before this feature existed can't be matched: its workspace owner can disconnect it..." |
*
* @param {Meta_Status_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const meta_status_none = /** @type {((inputs?: Meta_Status_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Meta_Status_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.meta_status_none(inputs)
	if (locale === "cs") return __cs.meta_status_none(inputs)
	return __en.meta_status_none(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut received your request and is deleting your data." |
*
* @param {Meta_Status_ReceivedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const meta_status_received = /** @type {((inputs?: Meta_Status_ReceivedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Meta_Status_ReceivedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.meta_status_received(inputs)
	if (locale === "cs") return __cs.meta_status_received(inputs)
	return __en.meta_status_received(inputs)
});
/**
* | output |
* | --- |
* | "Unknown confirmation code." |
*
* @param {Meta_Status_UnknownInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const meta_status_unknown = /** @type {((inputs?: Meta_Status_UnknownInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Meta_Status_UnknownInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.meta_status_unknown(inputs)
	if (locale === "cs") return __cs.meta_status_unknown(inputs)
	return __en.meta_status_unknown(inputs)
});
/**
* | output |
* | --- |
* | "A new passkey can now sign in to your Kronaut account, without your password." |
*
* @param {Passkey_Added_Notice_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_added_notice_body = /** @type {((inputs?: Passkey_Added_Notice_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_Added_Notice_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_added_notice_body(inputs)
	if (locale === "cs") return __cs.passkey_added_notice_body(inputs)
	return __en.passkey_added_notice_body(inputs)
});
/**
* | output |
* | --- |
* | "If you did this, you don't need to do anything." |
*
* @param {Passkey_Added_Notice_ExpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_added_notice_expected = /** @type {((inputs?: Passkey_Added_Notice_ExpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_Added_Notice_ExpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_added_notice_expected(inputs)
	if (locale === "cs") return __cs.passkey_added_notice_expected(inputs)
	return __en.passkey_added_notice_expected(inputs)
});
/**
* | output |
* | --- |
* | "A passkey was added to your Kronaut account" |
*
* @param {Passkey_Added_Notice_SubjectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_added_notice_subject = /** @type {((inputs?: Passkey_Added_Notice_SubjectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_Added_Notice_SubjectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_added_notice_subject(inputs)
	if (locale === "cs") return __cs.passkey_added_notice_subject(inputs)
	return __en.passkey_added_notice_subject(inputs)
});
/**
* | output |
* | --- |
* | "If it wasn't you, someone else can get into your account. Tell the person who runs this Kronaut right away." |
*
* @param {Passkey_Added_Notice_UnexpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_added_notice_unexpected = /** @type {((inputs?: Passkey_Added_Notice_UnexpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_Added_Notice_UnexpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_added_notice_unexpected(inputs)
	if (locale === "cs") return __cs.passkey_added_notice_unexpected(inputs)
	return __en.passkey_added_notice_unexpected(inputs)
});
/**
* | output |
* | --- |
* | "One of the passkeys of your Kronaut account no longer signs in to it. Your old recovery codes no longer work either: Kronaut showed new ones after the change..." |
*
* @param {Passkey_Removed_Notice_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_removed_notice_body = /** @type {((inputs?: Passkey_Removed_Notice_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_Removed_Notice_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_removed_notice_body(inputs)
	if (locale === "cs") return __cs.passkey_removed_notice_body(inputs)
	return __en.passkey_removed_notice_body(inputs)
});
/**
* | output |
* | --- |
* | "If you did this, delete it in your password manager or on your security key too." |
*
* @param {Passkey_Removed_Notice_ExpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_removed_notice_expected = /** @type {((inputs?: Passkey_Removed_Notice_ExpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_Removed_Notice_ExpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_removed_notice_expected(inputs)
	if (locale === "cs") return __cs.passkey_removed_notice_expected(inputs)
	return __en.passkey_removed_notice_expected(inputs)
});
/**
* | output |
* | --- |
* | "A passkey was removed from your Kronaut account" |
*
* @param {Passkey_Removed_Notice_SubjectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_removed_notice_subject = /** @type {((inputs?: Passkey_Removed_Notice_SubjectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_Removed_Notice_SubjectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_removed_notice_subject(inputs)
	if (locale === "cs") return __cs.passkey_removed_notice_subject(inputs)
	return __en.passkey_removed_notice_subject(inputs)
});
/**
* | output |
* | --- |
* | "If it wasn't you, change your password right away and tell the person who runs this Kronaut." |
*
* @param {Passkey_Removed_Notice_UnexpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_removed_notice_unexpected = /** @type {((inputs?: Passkey_Removed_Notice_UnexpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_Removed_Notice_UnexpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_removed_notice_unexpected(inputs)
	if (locale === "cs") return __cs.passkey_removed_notice_unexpected(inputs)
	return __en.passkey_removed_notice_unexpected(inputs)
});
/**
* | output |
* | --- |
* | "The password for your Kronaut account was changed, and your other sessions were signed out." |
*
* @param {Password_Notice_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const password_notice_body = /** @type {((inputs?: Password_Notice_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Password_Notice_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.password_notice_body(inputs)
	if (locale === "cs") return __cs.password_notice_body(inputs)
	return __en.password_notice_body(inputs)
});
/**
* | output |
* | --- |
* | "If you did this, you don't need to do anything." |
*
* @param {Password_Notice_ExpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const password_notice_expected = /** @type {((inputs?: Password_Notice_ExpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Password_Notice_ExpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.password_notice_expected(inputs)
	if (locale === "cs") return __cs.password_notice_expected(inputs)
	return __en.password_notice_expected(inputs)
});
/**
* | output |
* | --- |
* | "Your Kronaut password was changed" |
*
* @param {Password_Notice_SubjectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const password_notice_subject = /** @type {((inputs?: Password_Notice_SubjectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Password_Notice_SubjectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.password_notice_subject(inputs)
	if (locale === "cs") return __cs.password_notice_subject(inputs)
	return __en.password_notice_subject(inputs)
});
/**
* | output |
* | --- |
* | "If it wasn't you, ask the person who runs this Kronaut for a password reset link right away." |
*
* @param {Password_Notice_UnexpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const password_notice_unexpected = /** @type {((inputs?: Password_Notice_UnexpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Password_Notice_UnexpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.password_notice_unexpected(inputs)
	if (locale === "cs") return __cs.password_notice_unexpected(inputs)
	return __en.password_notice_unexpected(inputs)
});
/**
* | output |
* | --- |
* | "Enter this code to approve or reject posts: {code}" |
*
* @param {Review_Code_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_code_body = /** @type {((inputs: Review_Code_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Code_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_code_body(inputs)
	if (locale === "cs") return __cs.review_code_body(inputs)
	return __en.review_code_body(inputs)
});
/**
* | output |
* | --- |
* | "The code works for 10 minutes. If you didn't ask for it, ignore this email." |
*
* @param {Review_Code_ExpiryInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_code_expiry = /** @type {((inputs?: Review_Code_ExpiryInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Code_ExpiryInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_code_expiry(inputs)
	if (locale === "cs") return __cs.review_code_expiry(inputs)
	return __en.review_code_expiry(inputs)
});
/**
* | output |
* | --- |
* | "Your code for the {workspace} review" |
*
* @param {Review_Code_SubjectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_code_subject = /** @type {((inputs: Review_Code_SubjectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Code_SubjectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_code_subject(inputs)
	if (locale === "cs") return __cs.review_code_subject(inputs)
	return __en.review_code_subject(inputs)
});
/**
* | output |
* | --- |
* | "The {workspace} workspace asks you to review posts in Kronaut. You don't need an account." |
*
* @param {Review_Invite_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_invite_body = /** @type {((inputs: Review_Invite_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Invite_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_invite_body(inputs)
	if (locale === "cs") return __cs.review_invite_body(inputs)
	return __en.review_invite_body(inputs)
});
/**
* | output |
* | --- |
* | "Open the review: {url}" |
*
* @param {Review_Invite_OpenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_invite_open = /** @type {((inputs: Review_Invite_OpenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Invite_OpenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_invite_open(inputs)
	if (locale === "cs") return __cs.review_invite_open(inputs)
	return __en.review_invite_open(inputs)
});
/**
* | output |
* | --- |
* | "Don't forward this email: anyone with the link can read these posts." |
*
* @param {Review_Invite_PrivateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_invite_private = /** @type {((inputs?: Review_Invite_PrivateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Invite_PrivateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_invite_private(inputs)
	if (locale === "cs") return __cs.review_invite_private(inputs)
	return __en.review_invite_private(inputs)
});
/**
* | output |
* | --- |
* | "Posts from {workspace} are waiting for your review" |
*
* @param {Review_Invite_SubjectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_invite_subject = /** @type {((inputs: Review_Invite_SubjectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_Invite_SubjectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_invite_subject(inputs)
	if (locale === "cs") return __cs.review_invite_subject(inputs)
	return __en.review_invite_subject(inputs)
});
/**
* | output |
* | --- |
* | "You asked to add a second step to your Kronaut account: a passkey or an authenticator app." |
*
* @param {Setup_Link_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const setup_link_body = /** @type {((inputs?: Setup_Link_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Setup_Link_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.setup_link_body(inputs)
	if (locale === "cs") return __cs.setup_link_body(inputs)
	return __en.setup_link_body(inputs)
});
/**
* | output |
* | --- |
* | "The link works once, for 15 minutes." |
*
* @param {Setup_Link_ExpiryInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const setup_link_expiry = /** @type {((inputs?: Setup_Link_ExpiryInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Setup_Link_ExpiryInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.setup_link_expiry(inputs)
	if (locale === "cs") return __cs.setup_link_expiry(inputs)
	return __en.setup_link_expiry(inputs)
});
/**
* | output |
* | --- |
* | "Open this link and enter your password to go on: {url}" |
*
* @param {Setup_Link_OpenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const setup_link_open = /** @type {((inputs: Setup_Link_OpenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Setup_Link_OpenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.setup_link_open(inputs)
	if (locale === "cs") return __cs.setup_link_open(inputs)
	return __en.setup_link_open(inputs)
});
/**
* | output |
* | --- |
* | "Set up the second step of your Kronaut sign-in" |
*
* @param {Setup_Link_SubjectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const setup_link_subject = /** @type {((inputs?: Setup_Link_SubjectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Setup_Link_SubjectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.setup_link_subject(inputs)
	if (locale === "cs") return __cs.setup_link_subject(inputs)
	return __en.setup_link_subject(inputs)
});
/**
* | output |
* | --- |
* | "If you didn't ask for this, someone is signed in to your account. Don't open the link. Change your password in your account settings." |
*
* @param {Setup_Link_UnexpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const setup_link_unexpected = /** @type {((inputs?: Setup_Link_UnexpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Setup_Link_UnexpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.setup_link_unexpected(inputs)
	if (locale === "cs") return __cs.setup_link_unexpected(inputs)
	return __en.setup_link_unexpected(inputs)
});
/**
* | output |
* | --- |
* | "Someone entered your Kronaut password correctly and then a wrong sign-in code five times in a row." |
*
* @param {Wrong_Codes_Notice_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const wrong_codes_notice_body = /** @type {((inputs?: Wrong_Codes_Notice_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Wrong_Codes_Notice_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.wrong_codes_notice_body(inputs)
	if (locale === "cs") return __cs.wrong_codes_notice_body(inputs)
	return __en.wrong_codes_notice_body(inputs)
});
/**
* | output |
* | --- |
* | "If that was you, you don't need to do anything. Check that the clock on your phone is right." |
*
* @param {Wrong_Codes_Notice_ExpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const wrong_codes_notice_expected = /** @type {((inputs?: Wrong_Codes_Notice_ExpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Wrong_Codes_Notice_ExpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.wrong_codes_notice_expected(inputs)
	if (locale === "cs") return __cs.wrong_codes_notice_expected(inputs)
	return __en.wrong_codes_notice_expected(inputs)
});
/**
* | output |
* | --- |
* | "Wrong sign-in codes on your Kronaut account" |
*
* @param {Wrong_Codes_Notice_SubjectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const wrong_codes_notice_subject = /** @type {((inputs?: Wrong_Codes_Notice_SubjectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Wrong_Codes_Notice_SubjectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.wrong_codes_notice_subject(inputs)
	if (locale === "cs") return __cs.wrong_codes_notice_subject(inputs)
	return __en.wrong_codes_notice_subject(inputs)
});
/**
* | output |
* | --- |
* | "If it wasn't you, someone knows your password. Change it in your account settings right away, or ask the person who runs this Kronaut for a password reset link." |
*
* @param {Wrong_Codes_Notice_UnexpectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const wrong_codes_notice_unexpected = /** @type {((inputs?: Wrong_Codes_Notice_UnexpectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Wrong_Codes_Notice_UnexpectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.wrong_codes_notice_unexpected(inputs)
	if (locale === "cs") return __cs.wrong_codes_notice_unexpected(inputs)
	return __en.wrong_codes_notice_unexpected(inputs)
});