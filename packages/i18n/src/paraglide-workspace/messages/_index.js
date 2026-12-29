import { getLocale, experimentalStaticLocale } from "../runtime.js"

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{ count: NonNullable<unknown> }} Workspace_Closed_CanceledInputs */
/** @typedef {{ count: NonNullable<unknown> }} Workspace_Closed_EvergreenInputs */
/** @typedef {{}} Workspace_Closed_KeepInputs */
/** @typedef {{}} Workspace_Closed_Not_FoundInputs */
/** @typedef {{}} Workspace_Closed_PasswordInputs */
/** @typedef {{}} Workspace_Closed_TitleInputs */
/** @typedef {{}} Workspace_Closed_Too_LateInputs */
/** @typedef {{}} Workspace_Closed_UndoInputs */
/** @typedef {{}} Workspace_Closed_Undo_BodyInputs */
/** @typedef {{}} Workspace_Closed_Undo_ConfirmInputs */
/** @typedef {{ name: NonNullable<unknown> }} Workspace_Closed_Undo_TitleInputs */
/** @typedef {{ name: NonNullable<unknown> }} Workspace_Closed_UndoneInputs */
/** @typedef {{ when: NonNullable<unknown> }} Workspace_Closed_UntilInputs */
/** @typedef {{ when: NonNullable<unknown> }} Workspace_Data_AskedInputs */
/** @typedef {{ who: NonNullable<unknown>, when: NonNullable<unknown> }} Workspace_Data_Asked_ByInputs */
/** @typedef {{}} Workspace_Data_Being_MadeInputs */
/** @typedef {{}} Workspace_Data_ConflictInputs */
/** @typedef {{}} Workspace_Data_ContentsInputs */
/** @typedef {{}} Workspace_Data_DeleteInputs */
/** @typedef {{}} Workspace_Data_Delete_BodyInputs */
/** @typedef {{}} Workspace_Data_Delete_TitleInputs */
/** @typedef {{}} Workspace_Data_DeletedInputs */
/** @typedef {{}} Workspace_Data_DownloadInputs */
/** @typedef {{}} Workspace_Data_ExpiredInputs */
/** @typedef {{}} Workspace_Data_ExportInputs */
/** @typedef {{}} Workspace_Data_FailedInputs */
/** @typedef {{}} Workspace_Data_Failed_InternalInputs */
/** @typedef {{}} Workspace_Data_Failed_No_SpaceInputs */
/** @typedef {{}} Workspace_Data_Failed_Timed_OutInputs */
/** @typedef {{}} Workspace_Data_GoneInputs */
/** @typedef {{}} Workspace_Data_IntroInputs */
/** @typedef {{}} Workspace_Data_KeepInputs */
/** @typedef {{}} Workspace_Data_ListInputs */
/** @typedef {{}} Workspace_Data_MakeInputs */
/** @typedef {{}} Workspace_Data_Owners_OnlyInputs */
/** @typedef {{}} Workspace_Data_PasswordInputs */
/** @typedef {{}} Workspace_Data_PersonalInputs */
/** @typedef {{}} Workspace_Data_ReadyInputs */
/** @typedef {{}} Workspace_Data_RetryInputs */
/** @typedef {{}} Workspace_Data_RulesInputs */
/** @typedef {{}} Workspace_Data_StartedInputs */
/** @typedef {{}} Workspace_Data_TitleInputs */
/** @typedef {{}} Workspace_Data_Too_ManyInputs */
/** @typedef {{ size: NonNullable<unknown>, when: NonNullable<unknown> }} Workspace_Data_UntilInputs */
/** @typedef {{}} Workspace_Deletion_DaysInputs */
/** @typedef {{ name: NonNullable<unknown> }} Workspace_Deletion_DialogInputs */
/** @typedef {{ name: NonNullable<unknown>, when: NonNullable<unknown> }} Workspace_Deletion_DoneInputs */
/** @typedef {{}} Workspace_Deletion_ExportInputs */
/** @typedef {{}} Workspace_Deletion_ExportingInputs */
/** @typedef {{}} Workspace_Deletion_GoneInputs */
/** @typedef {{}} Workspace_Deletion_IntroInputs */
/** @typedef {{ name: NonNullable<unknown> }} Workspace_Deletion_NameInputs */
/** @typedef {{}} Workspace_Deletion_NowInputs */
/** @typedef {{}} Workspace_Deletion_OpenInputs */
/** @typedef {{}} Workspace_Deletion_PasswordInputs */
/** @typedef {{}} Workspace_Deletion_PostsInputs */
/** @typedef {{}} Workspace_Deletion_TitleInputs */
/** @typedef {{}} Workspace_Deletion_Wrong_NameInputs */
import * as __en from "./en.js"
import * as __sk from "./sk.js"
import * as __cs from "./cs.js"
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} post was canceled. You can move it back to draft and schedule it again." |
* | * | "{count} posts were canceled. You can move them back to draft and schedule them again." |
*
* @param {Workspace_Closed_CanceledInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_closed_canceled = /** @type {((inputs: Workspace_Closed_CanceledInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Closed_CanceledInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_closed_canceled(inputs)
	if (locale === "cs") return __cs.workspace_closed_canceled(inputs)
	return __en.workspace_closed_canceled(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} of them is an evergreen post. It isn't repeated on that channel until it is back in draft." |
* | * | "{count} of them are evergreen posts. They aren't repeated on those channels until they are back in draft." |
*
* @param {Workspace_Closed_EvergreenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_closed_evergreen = /** @type {((inputs: Workspace_Closed_EvergreenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Closed_EvergreenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_closed_evergreen(inputs)
	if (locale === "cs") return __cs.workspace_closed_evergreen(inputs)
	return __en.workspace_closed_evergreen(inputs)
});
/**
* | output |
* | --- |
* | "Leave it closed" |
*
* @param {Workspace_Closed_KeepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_closed_keep = /** @type {((inputs?: Workspace_Closed_KeepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Closed_KeepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_closed_keep(inputs)
	if (locale === "cs") return __cs.workspace_closed_keep(inputs)
	return __en.workspace_closed_keep(inputs)
});
/**
* | output |
* | --- |
* | "This workspace can't be opened again from here." |
*
* @param {Workspace_Closed_Not_FoundInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_closed_not_found = /** @type {((inputs?: Workspace_Closed_Not_FoundInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Closed_Not_FoundInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_closed_not_found(inputs)
	if (locale === "cs") return __cs.workspace_closed_not_found(inputs)
	return __en.workspace_closed_not_found(inputs)
});
/**
* | output |
* | --- |
* | "Opening a workspace again needs your password." |
*
* @param {Workspace_Closed_PasswordInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_closed_password = /** @type {((inputs?: Workspace_Closed_PasswordInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Closed_PasswordInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_closed_password(inputs)
	if (locale === "cs") return __cs.workspace_closed_password(inputs)
	return __en.workspace_closed_password(inputs)
});
/**
* | output |
* | --- |
* | "Closed workspaces" |
*
* @param {Workspace_Closed_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_closed_title = /** @type {((inputs?: Workspace_Closed_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Closed_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_closed_title(inputs)
	if (locale === "cs") return __cs.workspace_closed_title(inputs)
	return __en.workspace_closed_title(inputs)
});
/**
* | output |
* | --- |
* | "The 7 days are over, so this workspace can't be opened again." |
*
* @param {Workspace_Closed_Too_LateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_closed_too_late = /** @type {((inputs?: Workspace_Closed_Too_LateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Closed_Too_LateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_closed_too_late(inputs)
	if (locale === "cs") return __cs.workspace_closed_too_late(inputs)
	return __en.workspace_closed_too_late(inputs)
});
/**
* | output |
* | --- |
* | "Undo deletion" |
*
* @param {Workspace_Closed_UndoInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_closed_undo = /** @type {((inputs?: Workspace_Closed_UndoInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Closed_UndoInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_closed_undo(inputs)
	if (locale === "cs") return __cs.workspace_closed_undo(inputs)
	return __en.workspace_closed_undo(inputs)
});
/**
* | output |
* | --- |
* | "Members, API keys and review links work again. Posts that were scheduled stay canceled, and RSS feeds stay paused until you resume them." |
*
* @param {Workspace_Closed_Undo_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_closed_undo_body = /** @type {((inputs?: Workspace_Closed_Undo_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Closed_Undo_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_closed_undo_body(inputs)
	if (locale === "cs") return __cs.workspace_closed_undo_body(inputs)
	return __en.workspace_closed_undo_body(inputs)
});
/**
* | output |
* | --- |
* | "Open again" |
*
* @param {Workspace_Closed_Undo_ConfirmInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_closed_undo_confirm = /** @type {((inputs?: Workspace_Closed_Undo_ConfirmInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Closed_Undo_ConfirmInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_closed_undo_confirm(inputs)
	if (locale === "cs") return __cs.workspace_closed_undo_confirm(inputs)
	return __en.workspace_closed_undo_confirm(inputs)
});
/**
* | output |
* | --- |
* | "Open {name} again?" |
*
* @param {Workspace_Closed_Undo_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_closed_undo_title = /** @type {((inputs: Workspace_Closed_Undo_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Closed_Undo_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_closed_undo_title(inputs)
	if (locale === "cs") return __cs.workspace_closed_undo_title(inputs)
	return __en.workspace_closed_undo_title(inputs)
});
/**
* | output |
* | --- |
* | "{name} is open again." |
*
* @param {Workspace_Closed_UndoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_closed_undone = /** @type {((inputs: Workspace_Closed_UndoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Closed_UndoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_closed_undone(inputs)
	if (locale === "cs") return __cs.workspace_closed_undone(inputs)
	return __en.workspace_closed_undone(inputs)
});
/**
* | output |
* | --- |
* | "Will be deleted after {when}" |
*
* @param {Workspace_Closed_UntilInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_closed_until = /** @type {((inputs: Workspace_Closed_UntilInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Closed_UntilInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_closed_until(inputs)
	if (locale === "cs") return __cs.workspace_closed_until(inputs)
	return __en.workspace_closed_until(inputs)
});
/**
* | output |
* | --- |
* | "Asked for on {when} by someone who is no longer a member" |
*
* @param {Workspace_Data_AskedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_asked = /** @type {((inputs: Workspace_Data_AskedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_AskedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_asked(inputs)
	if (locale === "cs") return __cs.workspace_data_asked(inputs)
	return __en.workspace_data_asked(inputs)
});
/**
* | output |
* | --- |
* | "Asked for by {who} on {when}" |
*
* @param {Workspace_Data_Asked_ByInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_asked_by = /** @type {((inputs: Workspace_Data_Asked_ByInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_Asked_ByInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_asked_by(inputs)
	if (locale === "cs") return __cs.workspace_data_asked_by(inputs)
	return __en.workspace_data_asked_by(inputs)
});
/**
* | output |
* | --- |
* | "Being made" |
*
* @param {Workspace_Data_Being_MadeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_being_made = /** @type {((inputs?: Workspace_Data_Being_MadeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_Being_MadeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_being_made(inputs)
	if (locale === "cs") return __cs.workspace_data_being_made(inputs)
	return __en.workspace_data_being_made(inputs)
});
/**
* | output |
* | --- |
* | "An export is already being made." |
*
* @param {Workspace_Data_ConflictInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_conflict = /** @type {((inputs?: Workspace_Data_ConflictInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_ConflictInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_conflict(inputs)
	if (locale === "cs") return __cs.workspace_data_conflict(inputs)
	return __en.workspace_data_conflict(inputs)
});
/**
* | output |
* | --- |
* | "An export is one zip file with the posts, channels, approvals, comments, statistics and audit log of this workspace, and its media files. It holds no passwor..." |
*
* @param {Workspace_Data_ContentsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_contents = /** @type {((inputs?: Workspace_Data_ContentsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_ContentsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_contents(inputs)
	if (locale === "cs") return __cs.workspace_data_contents(inputs)
	return __en.workspace_data_contents(inputs)
});
/**
* | output |
* | --- |
* | "Delete now" |
*
* @param {Workspace_Data_DeleteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_delete = /** @type {((inputs?: Workspace_Data_DeleteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_DeleteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_delete(inputs)
	if (locale === "cs") return __cs.workspace_data_delete(inputs)
	return __en.workspace_data_delete(inputs)
});
/**
* | output |
* | --- |
* | "The file is gone at once. You can make a new export at any time." |
*
* @param {Workspace_Data_Delete_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_delete_body = /** @type {((inputs?: Workspace_Data_Delete_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_Delete_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_delete_body(inputs)
	if (locale === "cs") return __cs.workspace_data_delete_body(inputs)
	return __en.workspace_data_delete_body(inputs)
});
/**
* | output |
* | --- |
* | "Delete this export?" |
*
* @param {Workspace_Data_Delete_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_delete_title = /** @type {((inputs?: Workspace_Data_Delete_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_Delete_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_delete_title(inputs)
	if (locale === "cs") return __cs.workspace_data_delete_title(inputs)
	return __en.workspace_data_delete_title(inputs)
});
/**
* | output |
* | --- |
* | "The export is deleted" |
*
* @param {Workspace_Data_DeletedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_deleted = /** @type {((inputs?: Workspace_Data_DeletedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_DeletedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_deleted(inputs)
	if (locale === "cs") return __cs.workspace_data_deleted(inputs)
	return __en.workspace_data_deleted(inputs)
});
/**
* | output |
* | --- |
* | "Download" |
*
* @param {Workspace_Data_DownloadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_download = /** @type {((inputs?: Workspace_Data_DownloadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_DownloadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_download(inputs)
	if (locale === "cs") return __cs.workspace_data_download(inputs)
	return __en.workspace_data_download(inputs)
});
/**
* | output |
* | --- |
* | "Expired" |
*
* @param {Workspace_Data_ExpiredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_expired = /** @type {((inputs?: Workspace_Data_ExpiredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_ExpiredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_expired(inputs)
	if (locale === "cs") return __cs.workspace_data_expired(inputs)
	return __en.workspace_data_expired(inputs)
});
/**
* | output |
* | --- |
* | "Export" |
*
* @param {Workspace_Data_ExportInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_export = /** @type {((inputs?: Workspace_Data_ExportInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_ExportInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_export(inputs)
	if (locale === "cs") return __cs.workspace_data_export(inputs)
	return __en.workspace_data_export(inputs)
});
/**
* | output |
* | --- |
* | "Failed" |
*
* @param {Workspace_Data_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_failed = /** @type {((inputs?: Workspace_Data_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_failed(inputs)
	if (locale === "cs") return __cs.workspace_data_failed(inputs)
	return __en.workspace_data_failed(inputs)
});
/**
* | output |
* | --- |
* | "Something went wrong while it was being made." |
*
* @param {Workspace_Data_Failed_InternalInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_failed_internal = /** @type {((inputs?: Workspace_Data_Failed_InternalInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_Failed_InternalInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_failed_internal(inputs)
	if (locale === "cs") return __cs.workspace_data_failed_internal(inputs)
	return __en.workspace_data_failed_internal(inputs)
});
/**
* | output |
* | --- |
* | "The server has too little space for it. Whoever runs the server has to free some first." |
*
* @param {Workspace_Data_Failed_No_SpaceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_failed_no_space = /** @type {((inputs?: Workspace_Data_Failed_No_SpaceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_Failed_No_SpaceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_failed_no_space(inputs)
	if (locale === "cs") return __cs.workspace_data_failed_no_space(inputs)
	return __en.workspace_data_failed_no_space(inputs)
});
/**
* | output |
* | --- |
* | "It took too long." |
*
* @param {Workspace_Data_Failed_Timed_OutInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_failed_timed_out = /** @type {((inputs?: Workspace_Data_Failed_Timed_OutInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_Failed_Timed_OutInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_failed_timed_out(inputs)
	if (locale === "cs") return __cs.workspace_data_failed_timed_out(inputs)
	return __en.workspace_data_failed_timed_out(inputs)
});
/**
* | output |
* | --- |
* | "This export is not available any more." |
*
* @param {Workspace_Data_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_gone = /** @type {((inputs?: Workspace_Data_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_gone(inputs)
	if (locale === "cs") return __cs.workspace_data_gone(inputs)
	return __en.workspace_data_gone(inputs)
});
/**
* | output |
* | --- |
* | "Take a copy of everything in this workspace, or delete it." |
*
* @param {Workspace_Data_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_intro = /** @type {((inputs?: Workspace_Data_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_intro(inputs)
	if (locale === "cs") return __cs.workspace_data_intro(inputs)
	return __en.workspace_data_intro(inputs)
});
/**
* | output |
* | --- |
* | "Keep" |
*
* @param {Workspace_Data_KeepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_keep = /** @type {((inputs?: Workspace_Data_KeepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_KeepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_keep(inputs)
	if (locale === "cs") return __cs.workspace_data_keep(inputs)
	return __en.workspace_data_keep(inputs)
});
/**
* | output |
* | --- |
* | "Exports of the last 30 days" |
*
* @param {Workspace_Data_ListInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_list = /** @type {((inputs?: Workspace_Data_ListInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_ListInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_list(inputs)
	if (locale === "cs") return __cs.workspace_data_list(inputs)
	return __en.workspace_data_list(inputs)
});
/**
* | output |
* | --- |
* | "Make an export" |
*
* @param {Workspace_Data_MakeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_make = /** @type {((inputs?: Workspace_Data_MakeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_MakeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_make(inputs)
	if (locale === "cs") return __cs.workspace_data_make(inputs)
	return __en.workspace_data_make(inputs)
});
/**
* | output |
* | --- |
* | "Only owners can make and download exports." |
*
* @param {Workspace_Data_Owners_OnlyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_owners_only = /** @type {((inputs?: Workspace_Data_Owners_OnlyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_Owners_OnlyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_owners_only(inputs)
	if (locale === "cs") return __cs.workspace_data_owners_only(inputs)
	return __en.workspace_data_owners_only(inputs)
});
/**
* | output |
* | --- |
* | "An export holds everything in the workspace, so it needs your password." |
*
* @param {Workspace_Data_PasswordInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_password = /** @type {((inputs?: Workspace_Data_PasswordInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_PasswordInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_password(inputs)
	if (locale === "cs") return __cs.workspace_data_password(inputs)
	return __en.workspace_data_password(inputs)
});
/**
* | output |
* | --- |
* | "It does hold personal data, such as the names and email addresses of members and reviewers. Keep it somewhere safe." |
*
* @param {Workspace_Data_PersonalInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_personal = /** @type {((inputs?: Workspace_Data_PersonalInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_PersonalInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_personal(inputs)
	if (locale === "cs") return __cs.workspace_data_personal(inputs)
	return __en.workspace_data_personal(inputs)
});
/**
* | output |
* | --- |
* | "Ready" |
*
* @param {Workspace_Data_ReadyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_ready = /** @type {((inputs?: Workspace_Data_ReadyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_ReadyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_ready(inputs)
	if (locale === "cs") return __cs.workspace_data_ready(inputs)
	return __en.workspace_data_ready(inputs)
});
/**
* | output |
* | --- |
* | "Try again" |
*
* @param {Workspace_Data_RetryInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_retry = /** @type {((inputs?: Workspace_Data_RetryInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_RetryInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_retry(inputs)
	if (locale === "cs") return __cs.workspace_data_retry(inputs)
	return __en.workspace_data_retry(inputs)
});
/**
* | output |
* | --- |
* | "When it is ready, every owner gets an email, if this server can send email. The file is deleted after 3 days, or when a newer export is ready." |
*
* @param {Workspace_Data_RulesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_rules = /** @type {((inputs?: Workspace_Data_RulesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_RulesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_rules(inputs)
	if (locale === "cs") return __cs.workspace_data_rules(inputs)
	return __en.workspace_data_rules(inputs)
});
/**
* | output |
* | --- |
* | "The export is being made" |
*
* @param {Workspace_Data_StartedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_started = /** @type {((inputs?: Workspace_Data_StartedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_StartedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_started(inputs)
	if (locale === "cs") return __cs.workspace_data_started(inputs)
	return __en.workspace_data_started(inputs)
});
/**
* | output |
* | --- |
* | "Workspace data" |
*
* @param {Workspace_Data_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_title = /** @type {((inputs?: Workspace_Data_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_title(inputs)
	if (locale === "cs") return __cs.workspace_data_title(inputs)
	return __en.workspace_data_title(inputs)
});
/**
* | output |
* | --- |
* | "This workspace has made too many exports today. Try again tomorrow." |
*
* @param {Workspace_Data_Too_ManyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_too_many = /** @type {((inputs?: Workspace_Data_Too_ManyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_Too_ManyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_too_many(inputs)
	if (locale === "cs") return __cs.workspace_data_too_many(inputs)
	return __en.workspace_data_too_many(inputs)
});
/**
* | output |
* | --- |
* | "{size}, available until {when}" |
*
* @param {Workspace_Data_UntilInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_until = /** @type {((inputs: Workspace_Data_UntilInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_UntilInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_until(inputs)
	if (locale === "cs") return __cs.workspace_data_until(inputs)
	return __en.workspace_data_until(inputs)
});
/**
* | output |
* | --- |
* | "For 7 days any owner can undo this in their account settings. Every owner gets an email, if this server can send email." |
*
* @param {Workspace_Deletion_DaysInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_deletion_days = /** @type {((inputs?: Workspace_Deletion_DaysInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Deletion_DaysInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_deletion_days(inputs)
	if (locale === "cs") return __cs.workspace_deletion_days(inputs)
	return __en.workspace_deletion_days(inputs)
});
/**
* | output |
* | --- |
* | "Delete {name}?" |
*
* @param {Workspace_Deletion_DialogInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_deletion_dialog = /** @type {((inputs: Workspace_Deletion_DialogInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Deletion_DialogInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_deletion_dialog(inputs)
	if (locale === "cs") return __cs.workspace_deletion_dialog(inputs)
	return __en.workspace_deletion_dialog(inputs)
});
/**
* | output |
* | --- |
* | "{name} is closed. It will be deleted after {when}." |
*
* @param {Workspace_Deletion_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_deletion_done = /** @type {((inputs: Workspace_Deletion_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Deletion_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_deletion_done(inputs)
	if (locale === "cs") return __cs.workspace_deletion_done(inputs)
	return __en.workspace_deletion_done(inputs)
});
/**
* | output |
* | --- |
* | "Want to keep a copy? Make an export first." |
*
* @param {Workspace_Deletion_ExportInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_deletion_export = /** @type {((inputs?: Workspace_Deletion_ExportInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Deletion_ExportInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_deletion_export(inputs)
	if (locale === "cs") return __cs.workspace_deletion_export(inputs)
	return __en.workspace_deletion_export(inputs)
});
/**
* | output |
* | --- |
* | "An export is still being made. Wait until it is ready, then delete the workspace." |
*
* @param {Workspace_Deletion_ExportingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_deletion_exporting = /** @type {((inputs?: Workspace_Deletion_ExportingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Deletion_ExportingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_deletion_exporting(inputs)
	if (locale === "cs") return __cs.workspace_deletion_exporting(inputs)
	return __en.workspace_deletion_exporting(inputs)
});
/**
* | output |
* | --- |
* | "After that, posts, media, statistics, channels and the audit log are deleted for good. Backups of the server keep them until they rotate out." |
*
* @param {Workspace_Deletion_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_deletion_gone = /** @type {((inputs?: Workspace_Deletion_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Deletion_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_deletion_gone(inputs)
	if (locale === "cs") return __cs.workspace_deletion_gone(inputs)
	return __en.workspace_deletion_gone(inputs)
});
/**
* | output |
* | --- |
* | "Nobody can open the workspace any more, and nothing more is published from it. You have 7 days to undo this." |
*
* @param {Workspace_Deletion_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_deletion_intro = /** @type {((inputs?: Workspace_Deletion_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Deletion_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_deletion_intro(inputs)
	if (locale === "cs") return __cs.workspace_deletion_intro(inputs)
	return __en.workspace_deletion_intro(inputs)
});
/**
* | output |
* | --- |
* | "Type the name of the workspace, {name}, to confirm" |
*
* @param {Workspace_Deletion_NameInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_deletion_name = /** @type {((inputs: Workspace_Deletion_NameInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Deletion_NameInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_deletion_name(inputs)
	if (locale === "cs") return __cs.workspace_deletion_name(inputs)
	return __en.workspace_deletion_name(inputs)
});
/**
* | output |
* | --- |
* | "Nobody gets in any more: no members, API keys, agents or review links." |
*
* @param {Workspace_Deletion_NowInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_deletion_now = /** @type {((inputs?: Workspace_Deletion_NowInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Deletion_NowInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_deletion_now(inputs)
	if (locale === "cs") return __cs.workspace_deletion_now(inputs)
	return __en.workspace_deletion_now(inputs)
});
/**
* | output |
* | --- |
* | "Delete workspace" |
*
* @param {Workspace_Deletion_OpenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_deletion_open = /** @type {((inputs?: Workspace_Deletion_OpenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Deletion_OpenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_deletion_open(inputs)
	if (locale === "cs") return __cs.workspace_deletion_open(inputs)
	return __en.workspace_deletion_open(inputs)
});
/**
* | output |
* | --- |
* | "Deleting a workspace needs your password." |
*
* @param {Workspace_Deletion_PasswordInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_deletion_password = /** @type {((inputs?: Workspace_Deletion_PasswordInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Deletion_PasswordInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_deletion_password(inputs)
	if (locale === "cs") return __cs.workspace_deletion_password(inputs)
	return __en.workspace_deletion_password(inputs)
});
/**
* | output |
* | --- |
* | "Scheduled posts are canceled. A post that is being sent right now may still go out. Posts already on the networks stay there." |
*
* @param {Workspace_Deletion_PostsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_deletion_posts = /** @type {((inputs?: Workspace_Deletion_PostsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Deletion_PostsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_deletion_posts(inputs)
	if (locale === "cs") return __cs.workspace_deletion_posts(inputs)
	return __en.workspace_deletion_posts(inputs)
});
/**
* | output |
* | --- |
* | "Delete this workspace" |
*
* @param {Workspace_Deletion_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_deletion_title = /** @type {((inputs?: Workspace_Deletion_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Deletion_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_deletion_title(inputs)
	if (locale === "cs") return __cs.workspace_deletion_title(inputs)
	return __en.workspace_deletion_title(inputs)
});
/**
* | output |
* | --- |
* | "That is not the name of this workspace." |
*
* @param {Workspace_Deletion_Wrong_NameInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_deletion_wrong_name = /** @type {((inputs?: Workspace_Deletion_Wrong_NameInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Deletion_Wrong_NameInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_deletion_wrong_name(inputs)
	if (locale === "cs") return __cs.workspace_deletion_wrong_name(inputs)
	return __en.workspace_deletion_wrong_name(inputs)
});