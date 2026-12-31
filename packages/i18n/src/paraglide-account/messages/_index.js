import { getLocale, experimentalStaticLocale } from "../runtime.js"

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{ count: NonNullable<unknown> }} Account_Closed_CanceledInputs */
/** @typedef {{ count: NonNullable<unknown> }} Account_Closed_EvergreenInputs */
/** @typedef {{}} Account_Closed_KeepInputs */
/** @typedef {{}} Account_Closed_Not_FoundInputs */
/** @typedef {{}} Account_Closed_PasswordInputs */
/** @typedef {{}} Account_Closed_TitleInputs */
/** @typedef {{}} Account_Closed_Too_LateInputs */
/** @typedef {{}} Account_Closed_UndoInputs */
/** @typedef {{}} Account_Closed_Undo_BodyInputs */
/** @typedef {{}} Account_Closed_Undo_ConfirmInputs */
/** @typedef {{ name: NonNullable<unknown> }} Account_Closed_Undo_TitleInputs */
/** @typedef {{ name: NonNullable<unknown> }} Account_Closed_UndoneInputs */
/** @typedef {{ when: NonNullable<unknown> }} Account_Closed_UntilInputs */
/** @typedef {{}} Account_Display_NameInputs */
/** @typedef {{}} Account_Name_FailedInputs */
/** @typedef {{}} Account_Name_SavedInputs */
/** @typedef {{}} Account_Not_SetInputs */
/** @typedef {{}} Account_Page_TitleInputs */
/** @typedef {{}} Account_Password_ChangeInputs */
/** @typedef {{}} Account_Password_ChangedInputs */
/** @typedef {{}} Account_Password_CurrentInputs */
/** @typedef {{}} Account_Password_FailedInputs */
/** @typedef {{}} Account_Password_IncorrectInputs */
/** @typedef {{}} Account_Password_Or_Code_IncorrectInputs */
/** @typedef {{}} Account_Password_RepeatInputs */
/** @typedef {{}} Account_Password_Save_PasskeyInputs */
/** @typedef {{}} Account_Password_UnsureInputs */
/** @typedef {{}} Account_Preferences_TitleInputs */
/** @typedef {{}} Account_Profile_TitleInputs */
/** @typedef {{}} Account_SavingInputs */
/** @typedef {{}} Account_ThemeInputs */
/** @typedef {{}} Account_Theme_DarkInputs */
/** @typedef {{}} Account_Theme_LightInputs */
/** @typedef {{}} Account_Theme_SystemInputs */
/** @typedef {{}} Factor_AppInputs */
/** @typedef {{}} Factor_App_AbsentInputs */
/** @typedef {{}} Factor_App_AddedInputs */
/** @typedef {{}} Factor_App_NoneInputs */
/** @typedef {{}} Factor_App_OffInputs */
/** @typedef {{}} Factor_App_OnInputs */
/** @typedef {{}} Factor_App_TitleInputs */
/** @typedef {{}} Factor_Card_TitleInputs */
/** @typedef {{}} Factor_Change_UnsureInputs */
/** @typedef {{}} Factor_CodesInputs */
/** @typedef {{}} Factor_Codes_BodyInputs */
/** @typedef {{}} Factor_Codes_CopiedInputs */
/** @typedef {{}} Factor_Codes_FirstInputs */
/** @typedef {{ count: NonNullable<unknown> }} Factor_Codes_LeftInputs */
/** @typedef {{}} Factor_Codes_SavedInputs */
/** @typedef {{}} Factor_Codes_TitleInputs */
/** @typedef {{}} Factor_ContinueInputs */
/** @typedef {{}} Factor_CopyInputs */
/** @typedef {{}} Factor_Copy_FailedInputs */
/** @typedef {{}} Factor_DoneInputs */
/** @typedef {{}} Factor_DownloadInputs */
/** @typedef {{}} Factor_IntroInputs */
/** @typedef {{}} Factor_LaterInputs */
/** @typedef {{}} Factor_Left_CodesInputs */
/** @typedef {{}} Factor_Link_Open_BodyInputs */
/** @typedef {{}} Factor_Link_SendInputs */
/** @typedef {{}} Factor_Link_SentInputs */
/** @typedef {{}} Factor_Link_UnsentInputs */
/** @typedef {{}} Factor_Link_WaitInputs */
/** @typedef {{}} Factor_Link_WhyInputs */
/** @typedef {{}} Factor_Link_Wrong_PasswordInputs */
/** @typedef {{}} Factor_Lost_BodyInputs */
/** @typedef {{}} Factor_Lost_GoInputs */
/** @typedef {{}} Factor_Lost_TitleInputs */
/** @typedef {{}} Factor_Maybe_OnInputs */
/** @typedef {{}} Factor_NeededInputs */
/** @typedef {{}} Factor_No_BrowserInputs */
/** @typedef {{}} Factor_No_HostInputs */
/** @typedef {{}} Factor_Open_AppInputs */
/** @typedef {{}} Factor_PickInputs */
/** @typedef {{}} Factor_Pick_App_HintInputs */
/** @typedef {{}} Factor_Pick_PasskeyInputs */
/** @typedef {{}} Factor_Pick_Passkey_HintInputs */
/** @typedef {{}} Factor_Prove_AppInputs */
/** @typedef {{}} Factor_Prove_PasskeyInputs */
/** @typedef {{}} Factor_Qr_LabelInputs */
/** @typedef {{}} Factor_RemoveInputs */
/** @typedef {{}} Factor_Remove_BesideInputs */
/** @typedef {{}} Factor_Remove_Beside_LabelInputs */
/** @typedef {{}} Factor_Remove_BodyInputs */
/** @typedef {{}} Factor_Remove_LabelInputs */
/** @typedef {{}} Factor_RemovedInputs */
/** @typedef {{}} Factor_RenewInputs */
/** @typedef {{}} Factor_Renew_BodyInputs */
/** @typedef {{}} Factor_ReplaceInputs */
/** @typedef {{}} Factor_Replace_BodyInputs */
/** @typedef {{}} Factor_Replace_RightInputs */
/** @typedef {{}} Factor_Replace_TitleInputs */
/** @typedef {{}} Factor_Right_OverInputs */
/** @typedef {{}} Factor_ScanInputs */
/** @typedef {{}} Factor_Secret_LabelInputs */
/** @typedef {{}} Factor_Set_UpInputs */
/** @typedef {{}} Factor_Setup_ExpiredInputs */
/** @typedef {{}} Factor_TitleInputs */
/** @typedef {{}} Factor_Turn_OnInputs */
/** @typedef {{}} Passkey_AddInputs */
/** @typedef {{}} Passkey_AddedInputs */
/** @typedef {{ number: NonNullable<unknown> }} Passkey_Default_NameInputs */
/** @typedef {{}} Passkey_ExistsInputs */
/** @typedef {{ host: NonNullable<unknown> }} Passkey_Host_BareInputs */
/** @typedef {{ host: NonNullable<unknown> }} Passkey_Host_MaybeInputs */
/** @typedef {{}} Passkey_IntroInputs */
/** @typedef {{}} Passkey_KeepInputs */
/** @typedef {{}} Passkey_LimitInputs */
/** @typedef {{}} Passkey_ListInputs */
/** @typedef {{ date: NonNullable<unknown> }} Passkey_MadeInputs */
/** @typedef {{}} Passkey_MakeInputs */
/** @typedef {{}} Passkey_Maybe_MadeInputs */
/** @typedef {{}} Passkey_NameInputs */
/** @typedef {{}} Passkey_NoneInputs */
/** @typedef {{}} Passkey_Not_MadeInputs */
/** @typedef {{}} Passkey_One_DeviceInputs */
/** @typedef {{}} Passkey_RefusedInputs */
/** @typedef {{}} Passkey_RemoveInputs */
/** @typedef {{}} Passkey_Remove_LastInputs */
/** @typedef {{ name: NonNullable<unknown> }} Passkey_Remove_OneInputs */
/** @typedef {{}} Passkey_Remove_OtherInputs */
/** @typedef {{}} Passkey_RemovedInputs */
/** @typedef {{}} Passkey_RenameInputs */
/** @typedef {{}} Passkey_Rename_BodyInputs */
/** @typedef {{ name: NonNullable<unknown> }} Passkey_Rename_OneInputs */
/** @typedef {{}} Passkey_RenamedInputs */
/** @typedef {{}} Passkey_StaleInputs */
/** @typedef {{}} Passkey_SyncedInputs */
/** @typedef {{}} Passkey_TitleInputs */
/** @typedef {{}} Passkey_UnsupportedInputs */
/** @typedef {{ date: NonNullable<unknown> }} Passkey_UsedInputs */
/** @typedef {{ email: NonNullable<unknown> }} Sign_Up_Address_ChangedInputs */
/** @typedef {{}} Sign_Up_BackInputs */
/** @typedef {{}} Sign_Up_ClosedInputs */
/** @typedef {{}} Sign_Up_ConfirmInputs */
/** @typedef {{}} Sign_Up_ContinueInputs */
/** @typedef {{}} Sign_Up_DoneInputs */
/** @typedef {{}} Sign_Up_Done_BodyInputs */
/** @typedef {{}} Sign_Up_Have_AccountInputs */
/** @typedef {{}} Sign_Up_Other_AccountInputs */
/** @typedef {{}} Sign_Up_PasswordInputs */
/** @typedef {{ email: NonNullable<unknown> }} Sign_Up_Password_SubtitleInputs */
/** @typedef {{}} Sign_Up_Password_TitleInputs */
/** @typedef {{ email: NonNullable<unknown> }} Sign_Up_Ready_ForInputs */
/** @typedef {{}} Sign_Up_Set_PasswordInputs */
/** @typedef {{ step: NonNullable<unknown>, of: NonNullable<unknown> }} Sign_Up_StepInputs */
/** @typedef {{}} Sign_Up_SubmitInputs */
/** @typedef {{}} Sign_Up_SubmittingInputs */
/** @typedef {{ email: NonNullable<unknown> }} Sign_Up_SubtitleInputs */
/** @typedef {{ email: NonNullable<unknown> }} Sign_Up_TakenInputs */
/** @typedef {{}} Sign_Up_TitleInputs */
/** @typedef {{}} Sign_Up_WorkspaceInputs */
/** @typedef {{}} Sign_Up_Workspace_HintInputs */
/** @typedef {{ max: NonNullable<unknown> }} Sign_Up_Workspace_RefusedInputs */
import * as __en from "./en.js"
import * as __sk from "./sk.js"
import * as __cs from "./cs.js"
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} post was canceled. You can move it back to draft and schedule it again." |
* | * | "{count} posts were canceled. You can move them back to draft and schedule them again." |
*
* @param {Account_Closed_CanceledInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_closed_canceled = /** @type {((inputs: Account_Closed_CanceledInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Closed_CanceledInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_closed_canceled(inputs)
	if (locale === "cs") return __cs.account_closed_canceled(inputs)
	return __en.account_closed_canceled(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} of them is an evergreen post. It isn't repeated on that channel until it is back in draft." |
* | * | "{count} of them are evergreen posts. They aren't repeated on those channels until they are back in draft." |
*
* @param {Account_Closed_EvergreenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_closed_evergreen = /** @type {((inputs: Account_Closed_EvergreenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Closed_EvergreenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_closed_evergreen(inputs)
	if (locale === "cs") return __cs.account_closed_evergreen(inputs)
	return __en.account_closed_evergreen(inputs)
});
/**
* | output |
* | --- |
* | "Leave it closed" |
*
* @param {Account_Closed_KeepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_closed_keep = /** @type {((inputs?: Account_Closed_KeepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Closed_KeepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_closed_keep(inputs)
	if (locale === "cs") return __cs.account_closed_keep(inputs)
	return __en.account_closed_keep(inputs)
});
/**
* | output |
* | --- |
* | "This workspace can't be opened again from here." |
*
* @param {Account_Closed_Not_FoundInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_closed_not_found = /** @type {((inputs?: Account_Closed_Not_FoundInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Closed_Not_FoundInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_closed_not_found(inputs)
	if (locale === "cs") return __cs.account_closed_not_found(inputs)
	return __en.account_closed_not_found(inputs)
});
/**
* | output |
* | --- |
* | "Opening a workspace again needs your password." |
*
* @param {Account_Closed_PasswordInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_closed_password = /** @type {((inputs?: Account_Closed_PasswordInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Closed_PasswordInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_closed_password(inputs)
	if (locale === "cs") return __cs.account_closed_password(inputs)
	return __en.account_closed_password(inputs)
});
/**
* | output |
* | --- |
* | "Closed workspaces" |
*
* @param {Account_Closed_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_closed_title = /** @type {((inputs?: Account_Closed_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Closed_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_closed_title(inputs)
	if (locale === "cs") return __cs.account_closed_title(inputs)
	return __en.account_closed_title(inputs)
});
/**
* | output |
* | --- |
* | "The 7 days are over, so this workspace can't be opened again." |
*
* @param {Account_Closed_Too_LateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_closed_too_late = /** @type {((inputs?: Account_Closed_Too_LateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Closed_Too_LateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_closed_too_late(inputs)
	if (locale === "cs") return __cs.account_closed_too_late(inputs)
	return __en.account_closed_too_late(inputs)
});
/**
* | output |
* | --- |
* | "Undo deletion" |
*
* @param {Account_Closed_UndoInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_closed_undo = /** @type {((inputs?: Account_Closed_UndoInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Closed_UndoInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_closed_undo(inputs)
	if (locale === "cs") return __cs.account_closed_undo(inputs)
	return __en.account_closed_undo(inputs)
});
/**
* | output |
* | --- |
* | "Members, API keys and review links work again. Posts that were scheduled stay canceled, and RSS feeds stay paused until you resume them." |
*
* @param {Account_Closed_Undo_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_closed_undo_body = /** @type {((inputs?: Account_Closed_Undo_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Closed_Undo_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_closed_undo_body(inputs)
	if (locale === "cs") return __cs.account_closed_undo_body(inputs)
	return __en.account_closed_undo_body(inputs)
});
/**
* | output |
* | --- |
* | "Open again" |
*
* @param {Account_Closed_Undo_ConfirmInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_closed_undo_confirm = /** @type {((inputs?: Account_Closed_Undo_ConfirmInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Closed_Undo_ConfirmInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_closed_undo_confirm(inputs)
	if (locale === "cs") return __cs.account_closed_undo_confirm(inputs)
	return __en.account_closed_undo_confirm(inputs)
});
/**
* | output |
* | --- |
* | "Open {name} again?" |
*
* @param {Account_Closed_Undo_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_closed_undo_title = /** @type {((inputs: Account_Closed_Undo_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Closed_Undo_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_closed_undo_title(inputs)
	if (locale === "cs") return __cs.account_closed_undo_title(inputs)
	return __en.account_closed_undo_title(inputs)
});
/**
* | output |
* | --- |
* | "{name} is open again." |
*
* @param {Account_Closed_UndoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_closed_undone = /** @type {((inputs: Account_Closed_UndoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Closed_UndoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_closed_undone(inputs)
	if (locale === "cs") return __cs.account_closed_undone(inputs)
	return __en.account_closed_undone(inputs)
});
/**
* | output |
* | --- |
* | "Will be deleted after {when}" |
*
* @param {Account_Closed_UntilInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_closed_until = /** @type {((inputs: Account_Closed_UntilInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Closed_UntilInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_closed_until(inputs)
	if (locale === "cs") return __cs.account_closed_until(inputs)
	return __en.account_closed_until(inputs)
});
/**
* | output |
* | --- |
* | "Name" |
*
* @param {Account_Display_NameInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_display_name = /** @type {((inputs?: Account_Display_NameInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Display_NameInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_display_name(inputs)
	if (locale === "cs") return __cs.account_display_name(inputs)
	return __en.account_display_name(inputs)
});
/**
* | output |
* | --- |
* | "Your name wasn't saved. Try again." |
*
* @param {Account_Name_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_name_failed = /** @type {((inputs?: Account_Name_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Name_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_name_failed(inputs)
	if (locale === "cs") return __cs.account_name_failed(inputs)
	return __en.account_name_failed(inputs)
});
/**
* | output |
* | --- |
* | "Name saved." |
*
* @param {Account_Name_SavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_name_saved = /** @type {((inputs?: Account_Name_SavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Name_SavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_name_saved(inputs)
	if (locale === "cs") return __cs.account_name_saved(inputs)
	return __en.account_name_saved(inputs)
});
/**
* | output |
* | --- |
* | "Not set" |
*
* @param {Account_Not_SetInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_not_set = /** @type {((inputs?: Account_Not_SetInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Not_SetInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_not_set(inputs)
	if (locale === "cs") return __cs.account_not_set(inputs)
	return __en.account_not_set(inputs)
});
/**
* | output |
* | --- |
* | "Account" |
*
* @param {Account_Page_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_page_title = /** @type {((inputs?: Account_Page_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Page_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_page_title(inputs)
	if (locale === "cs") return __cs.account_page_title(inputs)
	return __en.account_page_title(inputs)
});
/**
* | output |
* | --- |
* | "Change password" |
*
* @param {Account_Password_ChangeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_password_change = /** @type {((inputs?: Account_Password_ChangeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Password_ChangeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_password_change(inputs)
	if (locale === "cs") return __cs.account_password_change(inputs)
	return __en.account_password_change(inputs)
});
/**
* | output |
* | --- |
* | "Password changed. Other devices were signed out." |
*
* @param {Account_Password_ChangedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_password_changed = /** @type {((inputs?: Account_Password_ChangedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Password_ChangedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_password_changed(inputs)
	if (locale === "cs") return __cs.account_password_changed(inputs)
	return __en.account_password_changed(inputs)
});
/**
* | output |
* | --- |
* | "Current password" |
*
* @param {Account_Password_CurrentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_password_current = /** @type {((inputs?: Account_Password_CurrentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Password_CurrentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_password_current(inputs)
	if (locale === "cs") return __cs.account_password_current(inputs)
	return __en.account_password_current(inputs)
});
/**
* | output |
* | --- |
* | "Your password wasn't changed. Try again." |
*
* @param {Account_Password_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_password_failed = /** @type {((inputs?: Account_Password_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Password_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_password_failed(inputs)
	if (locale === "cs") return __cs.account_password_failed(inputs)
	return __en.account_password_failed(inputs)
});
/**
* | output |
* | --- |
* | "The current password is incorrect." |
*
* @param {Account_Password_IncorrectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_password_incorrect = /** @type {((inputs?: Account_Password_IncorrectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Password_IncorrectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_password_incorrect(inputs)
	if (locale === "cs") return __cs.account_password_incorrect(inputs)
	return __en.account_password_incorrect(inputs)
});
/**
* | output |
* | --- |
* | "The current password or the code is incorrect." |
*
* @param {Account_Password_Or_Code_IncorrectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_password_or_code_incorrect = /** @type {((inputs?: Account_Password_Or_Code_IncorrectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Password_Or_Code_IncorrectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_password_or_code_incorrect(inputs)
	if (locale === "cs") return __cs.account_password_or_code_incorrect(inputs)
	return __en.account_password_or_code_incorrect(inputs)
});
/**
* | output |
* | --- |
* | "Repeat new password" |
*
* @param {Account_Password_RepeatInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_password_repeat = /** @type {((inputs?: Account_Password_RepeatInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Password_RepeatInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_password_repeat(inputs)
	if (locale === "cs") return __cs.account_password_repeat(inputs)
	return __en.account_password_repeat(inputs)
});
/**
* | output |
* | --- |
* | "Save with a passkey" |
*
* @param {Account_Password_Save_PasskeyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_password_save_passkey = /** @type {((inputs?: Account_Password_Save_PasskeyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Password_Save_PasskeyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_password_save_passkey(inputs)
	if (locale === "cs") return __cs.account_password_save_passkey(inputs)
	return __en.account_password_save_passkey(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut couldn't confirm the change, so your new password may work already. If saving again fails, sign out and sign in with the new password." |
*
* @param {Account_Password_UnsureInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_password_unsure = /** @type {((inputs?: Account_Password_UnsureInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Password_UnsureInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_password_unsure(inputs)
	if (locale === "cs") return __cs.account_password_unsure(inputs)
	return __en.account_password_unsure(inputs)
});
/**
* | output |
* | --- |
* | "Preferences" |
*
* @param {Account_Preferences_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_preferences_title = /** @type {((inputs?: Account_Preferences_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Preferences_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_preferences_title(inputs)
	if (locale === "cs") return __cs.account_preferences_title(inputs)
	return __en.account_preferences_title(inputs)
});
/**
* | output |
* | --- |
* | "Profile" |
*
* @param {Account_Profile_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_profile_title = /** @type {((inputs?: Account_Profile_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Profile_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_profile_title(inputs)
	if (locale === "cs") return __cs.account_profile_title(inputs)
	return __en.account_profile_title(inputs)
});
/**
* | output |
* | --- |
* | "Saving…" |
*
* @param {Account_SavingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_saving = /** @type {((inputs?: Account_SavingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_SavingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_saving(inputs)
	if (locale === "cs") return __cs.account_saving(inputs)
	return __en.account_saving(inputs)
});
/**
* | output |
* | --- |
* | "Theme" |
*
* @param {Account_ThemeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_theme = /** @type {((inputs?: Account_ThemeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_ThemeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_theme(inputs)
	if (locale === "cs") return __cs.account_theme(inputs)
	return __en.account_theme(inputs)
});
/**
* | output |
* | --- |
* | "Dark" |
*
* @param {Account_Theme_DarkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_theme_dark = /** @type {((inputs?: Account_Theme_DarkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Theme_DarkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_theme_dark(inputs)
	if (locale === "cs") return __cs.account_theme_dark(inputs)
	return __en.account_theme_dark(inputs)
});
/**
* | output |
* | --- |
* | "Light" |
*
* @param {Account_Theme_LightInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_theme_light = /** @type {((inputs?: Account_Theme_LightInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Theme_LightInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_theme_light(inputs)
	if (locale === "cs") return __cs.account_theme_light(inputs)
	return __en.account_theme_light(inputs)
});
/**
* | output |
* | --- |
* | "System" |
*
* @param {Account_Theme_SystemInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const account_theme_system = /** @type {((inputs?: Account_Theme_SystemInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Account_Theme_SystemInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.account_theme_system(inputs)
	if (locale === "cs") return __cs.account_theme_system(inputs)
	return __en.account_theme_system(inputs)
});
/**
* | output |
* | --- |
* | "Authenticator app" |
*
* @param {Factor_AppInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_app = /** @type {((inputs?: Factor_AppInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_AppInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_app(inputs)
	if (locale === "cs") return __cs.factor_app(inputs)
	return __en.factor_app(inputs)
});
/**
* | output |
* | --- |
* | "Not set up. It's a good second way in, if you lose the device with your passkey." |
*
* @param {Factor_App_AbsentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_app_absent = /** @type {((inputs?: Factor_App_AbsentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_App_AbsentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_app_absent(inputs)
	if (locale === "cs") return __cs.factor_app_absent(inputs)
	return __en.factor_app_absent(inputs)
});
/**
* | output |
* | --- |
* | "Authenticator app added" |
*
* @param {Factor_App_AddedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_app_added = /** @type {((inputs?: Factor_App_AddedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_App_AddedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_app_added(inputs)
	if (locale === "cs") return __cs.factor_app_added(inputs)
	return __en.factor_app_added(inputs)
});
/**
* | output |
* | --- |
* | "Your password alone opens your account. Add a passkey or an authenticator app, so a stolen password isn't enough." |
*
* @param {Factor_App_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_app_none = /** @type {((inputs?: Factor_App_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_App_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_app_none(inputs)
	if (locale === "cs") return __cs.factor_app_none(inputs)
	return __en.factor_app_none(inputs)
});
/**
* | output |
* | --- |
* | "Switched off after too many wrong codes. Signing in with a passkey or a recovery code switches it back on." |
*
* @param {Factor_App_OffInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_app_off = /** @type {((inputs?: Factor_App_OffInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_App_OffInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_app_off(inputs)
	if (locale === "cs") return __cs.factor_app_off(inputs)
	return __en.factor_app_off(inputs)
});
/**
* | output |
* | --- |
* | "On. A code from this app signs you in, together with your password." |
*
* @param {Factor_App_OnInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_app_on = /** @type {((inputs?: Factor_App_OnInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_App_OnInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_app_on(inputs)
	if (locale === "cs") return __cs.factor_app_on(inputs)
	return __en.factor_app_on(inputs)
});
/**
* | output |
* | --- |
* | "Add an authenticator app" |
*
* @param {Factor_App_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_app_title = /** @type {((inputs?: Factor_App_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_App_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_app_title(inputs)
	if (locale === "cs") return __cs.factor_app_title(inputs)
	return __en.factor_app_title(inputs)
});
/**
* | output |
* | --- |
* | "Ways to sign in" |
*
* @param {Factor_Card_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_card_title = /** @type {((inputs?: Factor_Card_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Card_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_card_title(inputs)
	if (locale === "cs") return __cs.factor_card_title(inputs)
	return __en.factor_card_title(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut couldn't confirm this change, so it may be done already. The recovery codes you saved may no longer work. If a second step is still set up, make new ..." |
*
* @param {Factor_Change_UnsureInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_change_unsure = /** @type {((inputs?: Factor_Change_UnsureInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Change_UnsureInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_change_unsure(inputs)
	if (locale === "cs") return __cs.factor_change_unsure(inputs)
	return __en.factor_change_unsure(inputs)
});
/**
* | output |
* | --- |
* | "Recovery codes" |
*
* @param {Factor_CodesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_codes = /** @type {((inputs?: Factor_CodesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_CodesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_codes(inputs)
	if (locale === "cs") return __cs.factor_codes(inputs)
	return __en.factor_codes(inputs)
});
/**
* | output |
* | --- |
* | "If you lose your phone or your passkey, one of these codes gets you in. Each works once. You won't see them again, so keep them somewhere safe, away from you..." |
*
* @param {Factor_Codes_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_codes_body = /** @type {((inputs?: Factor_Codes_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Codes_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_codes_body(inputs)
	if (locale === "cs") return __cs.factor_codes_body(inputs)
	return __en.factor_codes_body(inputs)
});
/**
* | output |
* | --- |
* | "Recovery codes copied" |
*
* @param {Factor_Codes_CopiedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_codes_copied = /** @type {((inputs?: Factor_Codes_CopiedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Codes_CopiedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_codes_copied(inputs)
	if (locale === "cs") return __cs.factor_codes_copied(inputs)
	return __en.factor_codes_copied(inputs)
});
/**
* | output |
* | --- |
* | "Save these codes first and tick the box below. You won't see them again." |
*
* @param {Factor_Codes_FirstInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_codes_first = /** @type {((inputs?: Factor_Codes_FirstInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Codes_FirstInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_codes_first(inputs)
	if (locale === "cs") return __cs.factor_codes_first(inputs)
	return __en.factor_codes_first(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} code left" |
* | * | "{count} codes left" |
*
* @param {Factor_Codes_LeftInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_codes_left = /** @type {((inputs: Factor_Codes_LeftInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Codes_LeftInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_codes_left(inputs)
	if (locale === "cs") return __cs.factor_codes_left(inputs)
	return __en.factor_codes_left(inputs)
});
/**
* | output |
* | --- |
* | "I saved them" |
*
* @param {Factor_Codes_SavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_codes_saved = /** @type {((inputs?: Factor_Codes_SavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Codes_SavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_codes_saved(inputs)
	if (locale === "cs") return __cs.factor_codes_saved(inputs)
	return __en.factor_codes_saved(inputs)
});
/**
* | output |
* | --- |
* | "Save your recovery codes" |
*
* @param {Factor_Codes_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_codes_title = /** @type {((inputs?: Factor_Codes_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Codes_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_codes_title(inputs)
	if (locale === "cs") return __cs.factor_codes_title(inputs)
	return __en.factor_codes_title(inputs)
});
/**
* | output |
* | --- |
* | "Continue" |
*
* @param {Factor_ContinueInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_continue = /** @type {((inputs?: Factor_ContinueInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_ContinueInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_continue(inputs)
	if (locale === "cs") return __cs.factor_continue(inputs)
	return __en.factor_continue(inputs)
});
/**
* | output |
* | --- |
* | "Copy" |
*
* @param {Factor_CopyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_copy = /** @type {((inputs?: Factor_CopyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_CopyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_copy(inputs)
	if (locale === "cs") return __cs.factor_copy(inputs)
	return __en.factor_copy(inputs)
});
/**
* | output |
* | --- |
* | "Copying failed. Select the codes and copy them yourself." |
*
* @param {Factor_Copy_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_copy_failed = /** @type {((inputs?: Factor_Copy_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Copy_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_copy_failed(inputs)
	if (locale === "cs") return __cs.factor_copy_failed(inputs)
	return __en.factor_copy_failed(inputs)
});
/**
* | output |
* | --- |
* | "Done" |
*
* @param {Factor_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_done = /** @type {((inputs?: Factor_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_done(inputs)
	if (locale === "cs") return __cs.factor_done(inputs)
	return __en.factor_done(inputs)
});
/**
* | output |
* | --- |
* | "Download" |
*
* @param {Factor_DownloadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_download = /** @type {((inputs?: Factor_DownloadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_DownloadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_download(inputs)
	if (locale === "cs") return __cs.factor_download(inputs)
	return __en.factor_download(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut will ask for a code from an app on your phone when you sign in with your password. Have an authenticator app ready. It takes about two minutes." |
*
* @param {Factor_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_intro = /** @type {((inputs?: Factor_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_intro(inputs)
	if (locale === "cs") return __cs.factor_intro(inputs)
	return __en.factor_intro(inputs)
});
/**
* | output |
* | --- |
* | "Not now" |
*
* @param {Factor_LaterInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_later = /** @type {((inputs?: Factor_LaterInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_LaterInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_later(inputs)
	if (locale === "cs") return __cs.factor_later(inputs)
	return __en.factor_later(inputs)
});
/**
* | output |
* | --- |
* | "After this, you get in only with your password and a recovery code. When you do, set up a new passkey or an authenticator app right away." |
*
* @param {Factor_Left_CodesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_left_codes = /** @type {((inputs?: Factor_Left_CodesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Left_CodesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_left_codes(inputs)
	if (locale === "cs") return __cs.factor_left_codes(inputs)
	return __en.factor_left_codes(inputs)
});
/**
* | output |
* | --- |
* | "Enter your Kronaut password to go on." |
*
* @param {Factor_Link_Open_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_link_open_body = /** @type {((inputs?: Factor_Link_Open_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Link_Open_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_link_open_body(inputs)
	if (locale === "cs") return __cs.factor_link_open_body(inputs)
	return __en.factor_link_open_body(inputs)
});
/**
* | output |
* | --- |
* | "Email me the link" |
*
* @param {Factor_Link_SendInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_link_send = /** @type {((inputs?: Factor_Link_SendInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Link_SendInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_link_send(inputs)
	if (locale === "cs") return __cs.factor_link_send(inputs)
	return __en.factor_link_send(inputs)
});
/**
* | output |
* | --- |
* | "We sent it. Open the link within 15 minutes and enter your password." |
*
* @param {Factor_Link_SentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_link_sent = /** @type {((inputs?: Factor_Link_SentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Link_SentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_link_sent(inputs)
	if (locale === "cs") return __cs.factor_link_sent(inputs)
	return __en.factor_link_sent(inputs)
});
/**
* | output |
* | --- |
* | "The email wasn't sent. Try again in a minute, or ask the person who runs this Kronaut for a setup link." |
*
* @param {Factor_Link_UnsentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_link_unsent = /** @type {((inputs?: Factor_Link_UnsentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Link_UnsentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_link_unsent(inputs)
	if (locale === "cs") return __cs.factor_link_unsent(inputs)
	return __en.factor_link_unsent(inputs)
});
/**
* | output |
* | --- |
* | "A link was just sent. You can ask for another one in a minute." |
*
* @param {Factor_Link_WaitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_link_wait = /** @type {((inputs?: Factor_Link_WaitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Link_WaitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_link_wait(inputs)
	if (locale === "cs") return __cs.factor_link_wait(inputs)
	return __en.factor_link_wait(inputs)
});
/**
* | output |
* | --- |
* | "To make sure it's you, the setup starts from a link in your email." |
*
* @param {Factor_Link_WhyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_link_why = /** @type {((inputs?: Factor_Link_WhyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Link_WhyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_link_why(inputs)
	if (locale === "cs") return __cs.factor_link_why(inputs)
	return __en.factor_link_why(inputs)
});
/**
* | output |
* | --- |
* | "The password is incorrect." |
*
* @param {Factor_Link_Wrong_PasswordInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_link_wrong_password = /** @type {((inputs?: Factor_Link_Wrong_PasswordInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Link_Wrong_PasswordInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_link_wrong_password(inputs)
	if (locale === "cs") return __cs.factor_link_wrong_password(inputs)
	return __en.factor_link_wrong_password(inputs)
});
/**
* | output |
* | --- |
* | "The new way to sign in works now. If you lost the old phone or key, remove it in the settings. Only that signs out the devices that are still signed in." |
*
* @param {Factor_Lost_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_lost_body = /** @type {((inputs?: Factor_Lost_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Lost_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_lost_body(inputs)
	if (locale === "cs") return __cs.factor_lost_body(inputs)
	return __en.factor_lost_body(inputs)
});
/**
* | output |
* | --- |
* | "Go to the settings" |
*
* @param {Factor_Lost_GoInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_lost_go = /** @type {((inputs?: Factor_Lost_GoInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Lost_GoInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_lost_go(inputs)
	if (locale === "cs") return __cs.factor_lost_go(inputs)
	return __en.factor_lost_go(inputs)
});
/**
* | output |
* | --- |
* | "Did you lose a device?" |
*
* @param {Factor_Lost_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_lost_title = /** @type {((inputs?: Factor_Lost_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Lost_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_lost_title(inputs)
	if (locale === "cs") return __cs.factor_lost_title(inputs)
	return __en.factor_lost_title(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut couldn't confirm that the app was turned on, so it may be on already. Look in the settings, under Account, before you start again. If the app is on t..." |
*
* @param {Factor_Maybe_OnInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_maybe_on = /** @type {((inputs?: Factor_Maybe_OnInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Maybe_OnInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_maybe_on(inputs)
	if (locale === "cs") return __cs.factor_maybe_on(inputs)
	return __en.factor_maybe_on(inputs)
});
/**
* | output |
* | --- |
* | "Your role needs the second step, so you can replace the app but not remove it." |
*
* @param {Factor_NeededInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_needed = /** @type {((inputs?: Factor_NeededInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_NeededInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_needed(inputs)
	if (locale === "cs") return __cs.factor_needed(inputs)
	return __en.factor_needed(inputs)
});
/**
* | output |
* | --- |
* | "This browser doesn't support passkeys." |
*
* @param {Factor_No_BrowserInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_no_browser = /** @type {((inputs?: Factor_No_BrowserInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_No_BrowserInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_no_browser(inputs)
	if (locale === "cs") return __cs.factor_no_browser(inputs)
	return __en.factor_no_browser(inputs)
});
/**
* | output |
* | --- |
* | "Passkeys need a web address with HTTPS, and this Kronaut has none. The person who runs it can change that." |
*
* @param {Factor_No_HostInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_no_host = /** @type {((inputs?: Factor_No_HostInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_No_HostInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_no_host(inputs)
	if (locale === "cs") return __cs.factor_no_host(inputs)
	return __en.factor_no_host(inputs)
});
/**
* | output |
* | --- |
* | "Open in an app on this phone" |
*
* @param {Factor_Open_AppInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_open_app = /** @type {((inputs?: Factor_Open_AppInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Open_AppInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_open_app(inputs)
	if (locale === "cs") return __cs.factor_open_app(inputs)
	return __en.factor_open_app(inputs)
});
/**
* | output |
* | --- |
* | "Choose how you want to confirm that it's you when you sign in." |
*
* @param {Factor_PickInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_pick = /** @type {((inputs?: Factor_PickInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_PickInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_pick(inputs)
	if (locale === "cs") return __cs.factor_pick(inputs)
	return __en.factor_pick(inputs)
});
/**
* | output |
* | --- |
* | "A six-digit code from an app on your phone, beside your password." |
*
* @param {Factor_Pick_App_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_pick_app_hint = /** @type {((inputs?: Factor_Pick_App_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Pick_App_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_pick_app_hint(inputs)
	if (locale === "cs") return __cs.factor_pick_app_hint(inputs)
	return __en.factor_pick_app_hint(inputs)
});
/**
* | output |
* | --- |
* | "Passkey (recommended)" |
*
* @param {Factor_Pick_PasskeyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_pick_passkey = /** @type {((inputs?: Factor_Pick_PasskeyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Pick_PasskeyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_pick_passkey(inputs)
	if (locale === "cs") return __cs.factor_pick_passkey(inputs)
	return __en.factor_pick_passkey(inputs)
});
/**
* | output |
* | --- |
* | "A fingerprint, a face or the PIN of your device. Nobody can trick it out of you on a fake page." |
*
* @param {Factor_Pick_Passkey_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_pick_passkey_hint = /** @type {((inputs?: Factor_Pick_Passkey_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Pick_Passkey_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_pick_passkey_hint(inputs)
	if (locale === "cs") return __cs.factor_pick_passkey_hint(inputs)
	return __en.factor_pick_passkey_hint(inputs)
});
/**
* | output |
* | --- |
* | "Confirm that it's you first. Then you can add an authenticator app." |
*
* @param {Factor_Prove_AppInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_prove_app = /** @type {((inputs?: Factor_Prove_AppInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Prove_AppInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_prove_app(inputs)
	if (locale === "cs") return __cs.factor_prove_app(inputs)
	return __en.factor_prove_app(inputs)
});
/**
* | output |
* | --- |
* | "Confirm that it's you first. Then you can add a passkey." |
*
* @param {Factor_Prove_PasskeyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_prove_passkey = /** @type {((inputs?: Factor_Prove_PasskeyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Prove_PasskeyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_prove_passkey(inputs)
	if (locale === "cs") return __cs.factor_prove_passkey(inputs)
	return __en.factor_prove_passkey(inputs)
});
/**
* | output |
* | --- |
* | "QR code for your authenticator app" |
*
* @param {Factor_Qr_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_qr_label = /** @type {((inputs?: Factor_Qr_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Qr_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_qr_label(inputs)
	if (locale === "cs") return __cs.factor_qr_label(inputs)
	return __en.factor_qr_label(inputs)
});
/**
* | output |
* | --- |
* | "Remove the app" |
*
* @param {Factor_RemoveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_remove = /** @type {((inputs?: Factor_RemoveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_RemoveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_remove(inputs)
	if (locale === "cs") return __cs.factor_remove(inputs)
	return __en.factor_remove(inputs)
});
/**
* | output |
* | --- |
* | "You get ten new recovery codes, the old ones stop working, and other devices are signed out." |
*
* @param {Factor_Remove_BesideInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_remove_beside = /** @type {((inputs?: Factor_Remove_BesideInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Remove_BesideInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_remove_beside(inputs)
	if (locale === "cs") return __cs.factor_remove_beside(inputs)
	return __en.factor_remove_beside(inputs)
});
/**
* | output |
* | --- |
* | "Remove the authenticator app" |
*
* @param {Factor_Remove_Beside_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_remove_beside_label = /** @type {((inputs?: Factor_Remove_Beside_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Remove_Beside_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_remove_beside_label(inputs)
	if (locale === "cs") return __cs.factor_remove_beside_label(inputs)
	return __en.factor_remove_beside_label(inputs)
});
/**
* | output |
* | --- |
* | "Your password alone will open your account again. Your recovery codes are deleted, and other devices are signed out." |
*
* @param {Factor_Remove_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_remove_body = /** @type {((inputs?: Factor_Remove_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Remove_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_remove_body(inputs)
	if (locale === "cs") return __cs.factor_remove_body(inputs)
	return __en.factor_remove_body(inputs)
});
/**
* | output |
* | --- |
* | "Go back to the password alone" |
*
* @param {Factor_Remove_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_remove_label = /** @type {((inputs?: Factor_Remove_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Remove_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_remove_label(inputs)
	if (locale === "cs") return __cs.factor_remove_label(inputs)
	return __en.factor_remove_label(inputs)
});
/**
* | output |
* | --- |
* | "Authenticator app removed. Other devices were signed out." |
*
* @param {Factor_RemovedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_removed = /** @type {((inputs?: Factor_RemovedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_RemovedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_removed(inputs)
	if (locale === "cs") return __cs.factor_removed(inputs)
	return __en.factor_removed(inputs)
});
/**
* | output |
* | --- |
* | "Make new codes" |
*
* @param {Factor_RenewInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_renew = /** @type {((inputs?: Factor_RenewInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_RenewInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_renew(inputs)
	if (locale === "cs") return __cs.factor_renew(inputs)
	return __en.factor_renew(inputs)
});
/**
* | output |
* | --- |
* | "You get ten new recovery codes. The old ones stop working." |
*
* @param {Factor_Renew_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_renew_body = /** @type {((inputs?: Factor_Renew_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Renew_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_renew_body(inputs)
	if (locale === "cs") return __cs.factor_renew_body(inputs)
	return __en.factor_renew_body(inputs)
});
/**
* | output |
* | --- |
* | "Replace" |
*
* @param {Factor_ReplaceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_replace = /** @type {((inputs?: Factor_ReplaceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_ReplaceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_replace(inputs)
	if (locale === "cs") return __cs.factor_replace(inputs)
	return __en.factor_replace(inputs)
});
/**
* | output |
* | --- |
* | "Confirm that it's you first. Your old app and your old recovery codes work until you finish." |
*
* @param {Factor_Replace_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_replace_body = /** @type {((inputs?: Factor_Replace_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Replace_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_replace_body(inputs)
	if (locale === "cs") return __cs.factor_replace_body(inputs)
	return __en.factor_replace_body(inputs)
});
/**
* | output |
* | --- |
* | "You signed in with a recovery code, so you can set up a new app now. The old one stops working when you finish." |
*
* @param {Factor_Replace_RightInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_replace_right = /** @type {((inputs?: Factor_Replace_RightInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Replace_RightInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_replace_right(inputs)
	if (locale === "cs") return __cs.factor_replace_right(inputs)
	return __en.factor_replace_right(inputs)
});
/**
* | output |
* | --- |
* | "Replace your authenticator app" |
*
* @param {Factor_Replace_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_replace_title = /** @type {((inputs?: Factor_Replace_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Replace_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_replace_title(inputs)
	if (locale === "cs") return __cs.factor_replace_title(inputs)
	return __en.factor_replace_title(inputs)
});
/**
* | output |
* | --- |
* | "The time to set it up is over. Ask for a new link." |
*
* @param {Factor_Right_OverInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_right_over = /** @type {((inputs?: Factor_Right_OverInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Right_OverInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_right_over(inputs)
	if (locale === "cs") return __cs.factor_right_over(inputs)
	return __en.factor_right_over(inputs)
});
/**
* | output |
* | --- |
* | "Scan this with your authenticator app, then enter the code it shows." |
*
* @param {Factor_ScanInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_scan = /** @type {((inputs?: Factor_ScanInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_ScanInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_scan(inputs)
	if (locale === "cs") return __cs.factor_scan(inputs)
	return __en.factor_scan(inputs)
});
/**
* | output |
* | --- |
* | "Can't scan it? Enter this key in the app:" |
*
* @param {Factor_Secret_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_secret_label = /** @type {((inputs?: Factor_Secret_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Secret_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_secret_label(inputs)
	if (locale === "cs") return __cs.factor_secret_label(inputs)
	return __en.factor_secret_label(inputs)
});
/**
* | output |
* | --- |
* | "Set up" |
*
* @param {Factor_Set_UpInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_set_up = /** @type {((inputs?: Factor_Set_UpInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Set_UpInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_set_up(inputs)
	if (locale === "cs") return __cs.factor_set_up(inputs)
	return __en.factor_set_up(inputs)
});
/**
* | output |
* | --- |
* | "The setup has expired. Start again." |
*
* @param {Factor_Setup_ExpiredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_setup_expired = /** @type {((inputs?: Factor_Setup_ExpiredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Setup_ExpiredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_setup_expired(inputs)
	if (locale === "cs") return __cs.factor_setup_expired(inputs)
	return __en.factor_setup_expired(inputs)
});
/**
* | output |
* | --- |
* | "Add a second step" |
*
* @param {Factor_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_title = /** @type {((inputs?: Factor_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_title(inputs)
	if (locale === "cs") return __cs.factor_title(inputs)
	return __en.factor_title(inputs)
});
/**
* | output |
* | --- |
* | "Turn on" |
*
* @param {Factor_Turn_OnInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_turn_on = /** @type {((inputs?: Factor_Turn_OnInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Turn_OnInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_turn_on(inputs)
	if (locale === "cs") return __cs.factor_turn_on(inputs)
	return __en.factor_turn_on(inputs)
});
/**
* | output |
* | --- |
* | "Add a passkey" |
*
* @param {Passkey_AddInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_add = /** @type {((inputs?: Passkey_AddInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_AddInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_add(inputs)
	if (locale === "cs") return __cs.passkey_add(inputs)
	return __en.passkey_add(inputs)
});
/**
* | output |
* | --- |
* | "Passkey added" |
*
* @param {Passkey_AddedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_added = /** @type {((inputs?: Passkey_AddedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_AddedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_added(inputs)
	if (locale === "cs") return __cs.passkey_added(inputs)
	return __en.passkey_added(inputs)
});
/**
* | output |
* | --- |
* | "Passkey {number}" |
*
* @param {Passkey_Default_NameInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_default_name = /** @type {((inputs: Passkey_Default_NameInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_Default_NameInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_default_name(inputs)
	if (locale === "cs") return __cs.passkey_default_name(inputs)
	return __en.passkey_default_name(inputs)
});
/**
* | output |
* | --- |
* | "This device already has a passkey for your account." |
*
* @param {Passkey_ExistsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_exists = /** @type {((inputs?: Passkey_ExistsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_ExistsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_exists(inputs)
	if (locale === "cs") return __cs.passkey_exists(inputs)
	return __en.passkey_exists(inputs)
});
/**
* | output |
* | --- |
* | "This Kronaut runs right on {host}. Passkeys work only on the address they were made for. A later version will need an address in front of it, such as app.{ho..." |
*
* @param {Passkey_Host_BareInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_host_bare = /** @type {((inputs: Passkey_Host_BareInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_Host_BareInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_host_bare(inputs)
	if (locale === "cs") return __cs.passkey_host_bare(inputs)
	return __en.passkey_host_bare(inputs)
});
/**
* | output |
* | --- |
* | "Passkeys work only on the address they were made for. If {host} is your whole domain, with nothing of yours in front of it, this Kronaut will have to move to..." |
*
* @param {Passkey_Host_MaybeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_host_maybe = /** @type {((inputs: Passkey_Host_MaybeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_Host_MaybeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_host_maybe(inputs)
	if (locale === "cs") return __cs.passkey_host_maybe(inputs)
	return __en.passkey_host_maybe(inputs)
});
/**
* | output |
* | --- |
* | "Your browser asks where to keep it, then you unlock it. Next time it signs you in without your password." |
*
* @param {Passkey_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_intro = /** @type {((inputs?: Passkey_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_intro(inputs)
	if (locale === "cs") return __cs.passkey_intro(inputs)
	return __en.passkey_intro(inputs)
});
/**
* | output |
* | --- |
* | "Your role needs a second step. Add another passkey or an authenticator app before you remove this one." |
*
* @param {Passkey_KeepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_keep = /** @type {((inputs?: Passkey_KeepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_KeepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_keep(inputs)
	if (locale === "cs") return __cs.passkey_keep(inputs)
	return __en.passkey_keep(inputs)
});
/**
* | output |
* | --- |
* | "You already have ten passkeys. Remove one first." |
*
* @param {Passkey_LimitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_limit = /** @type {((inputs?: Passkey_LimitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_LimitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_limit(inputs)
	if (locale === "cs") return __cs.passkey_limit(inputs)
	return __en.passkey_limit(inputs)
});
/**
* | output |
* | --- |
* | "Passkeys" |
*
* @param {Passkey_ListInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_list = /** @type {((inputs?: Passkey_ListInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_ListInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_list(inputs)
	if (locale === "cs") return __cs.passkey_list(inputs)
	return __en.passkey_list(inputs)
});
/**
* | output |
* | --- |
* | "Added {date}" |
*
* @param {Passkey_MadeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_made = /** @type {((inputs: Passkey_MadeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_MadeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_made(inputs)
	if (locale === "cs") return __cs.passkey_made(inputs)
	return __en.passkey_made(inputs)
});
/**
* | output |
* | --- |
* | "Create the passkey" |
*
* @param {Passkey_MakeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_make = /** @type {((inputs?: Passkey_MakeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_MakeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_make(inputs)
	if (locale === "cs") return __cs.passkey_make(inputs)
	return __en.passkey_make(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut couldn't confirm that the passkey was saved, so it may work already. Look for it in the settings, under Account. If it was your first one, make new r..." |
*
* @param {Passkey_Maybe_MadeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_maybe_made = /** @type {((inputs?: Passkey_Maybe_MadeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_Maybe_MadeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_maybe_made(inputs)
	if (locale === "cs") return __cs.passkey_maybe_made(inputs)
	return __en.passkey_maybe_made(inputs)
});
/**
* | output |
* | --- |
* | "Name of the passkey" |
*
* @param {Passkey_NameInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_name = /** @type {((inputs?: Passkey_NameInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_NameInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_name(inputs)
	if (locale === "cs") return __cs.passkey_name(inputs)
	return __en.passkey_name(inputs)
});
/**
* | output |
* | --- |
* | "You have no passkey yet. With one you sign in without your password." |
*
* @param {Passkey_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_none = /** @type {((inputs?: Passkey_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_none(inputs)
	if (locale === "cs") return __cs.passkey_none(inputs)
	return __en.passkey_none(inputs)
});
/**
* | output |
* | --- |
* | "The passkey wasn't created. Try again." |
*
* @param {Passkey_Not_MadeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_not_made = /** @type {((inputs?: Passkey_Not_MadeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_Not_MadeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_not_made(inputs)
	if (locale === "cs") return __cs.passkey_not_made(inputs)
	return __en.passkey_not_made(inputs)
});
/**
* | output |
* | --- |
* | "only on one device" |
*
* @param {Passkey_One_DeviceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_one_device = /** @type {((inputs?: Passkey_One_DeviceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_One_DeviceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_one_device(inputs)
	if (locale === "cs") return __cs.passkey_one_device(inputs)
	return __en.passkey_one_device(inputs)
});
/**
* | output |
* | --- |
* | "That passkey can't be added. Try another device." |
*
* @param {Passkey_RefusedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_refused = /** @type {((inputs?: Passkey_RefusedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_RefusedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_refused(inputs)
	if (locale === "cs") return __cs.passkey_refused(inputs)
	return __en.passkey_refused(inputs)
});
/**
* | output |
* | --- |
* | "Remove" |
*
* @param {Passkey_RemoveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_remove = /** @type {((inputs?: Passkey_RemoveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_RemoveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_remove(inputs)
	if (locale === "cs") return __cs.passkey_remove(inputs)
	return __en.passkey_remove(inputs)
});
/**
* | output |
* | --- |
* | "Your password alone will open your account again. Your recovery codes are deleted, and other devices are signed out." |
*
* @param {Passkey_Remove_LastInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_remove_last = /** @type {((inputs?: Passkey_Remove_LastInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_Remove_LastInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_remove_last(inputs)
	if (locale === "cs") return __cs.passkey_remove_last(inputs)
	return __en.passkey_remove_last(inputs)
});
/**
* | output |
* | --- |
* | "Remove {name}" |
*
* @param {Passkey_Remove_OneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_remove_one = /** @type {((inputs: Passkey_Remove_OneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_Remove_OneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_remove_one(inputs)
	if (locale === "cs") return __cs.passkey_remove_one(inputs)
	return __en.passkey_remove_one(inputs)
});
/**
* | output |
* | --- |
* | "It will no longer sign you in. You get ten new recovery codes, the old ones stop working, and other devices are signed out." |
*
* @param {Passkey_Remove_OtherInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_remove_other = /** @type {((inputs?: Passkey_Remove_OtherInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_Remove_OtherInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_remove_other(inputs)
	if (locale === "cs") return __cs.passkey_remove_other(inputs)
	return __en.passkey_remove_other(inputs)
});
/**
* | output |
* | --- |
* | "Passkey removed. Other devices were signed out." |
*
* @param {Passkey_RemovedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_removed = /** @type {((inputs?: Passkey_RemovedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_RemovedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_removed(inputs)
	if (locale === "cs") return __cs.passkey_removed(inputs)
	return __en.passkey_removed(inputs)
});
/**
* | output |
* | --- |
* | "Rename" |
*
* @param {Passkey_RenameInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_rename = /** @type {((inputs?: Passkey_RenameInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_RenameInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_rename(inputs)
	if (locale === "cs") return __cs.passkey_rename(inputs)
	return __en.passkey_rename(inputs)
});
/**
* | output |
* | --- |
* | "Give it a name that tells you which device it's on." |
*
* @param {Passkey_Rename_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_rename_body = /** @type {((inputs?: Passkey_Rename_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_Rename_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_rename_body(inputs)
	if (locale === "cs") return __cs.passkey_rename_body(inputs)
	return __en.passkey_rename_body(inputs)
});
/**
* | output |
* | --- |
* | "Rename {name}" |
*
* @param {Passkey_Rename_OneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_rename_one = /** @type {((inputs: Passkey_Rename_OneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_Rename_OneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_rename_one(inputs)
	if (locale === "cs") return __cs.passkey_rename_one(inputs)
	return __en.passkey_rename_one(inputs)
});
/**
* | output |
* | --- |
* | "Passkey renamed" |
*
* @param {Passkey_RenamedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_renamed = /** @type {((inputs?: Passkey_RenamedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_RenamedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_renamed(inputs)
	if (locale === "cs") return __cs.passkey_renamed(inputs)
	return __en.passkey_renamed(inputs)
});
/**
* | output |
* | --- |
* | "Made for another address, so it doesn't work here. You can remove it." |
*
* @param {Passkey_StaleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_stale = /** @type {((inputs?: Passkey_StaleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_StaleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_stale(inputs)
	if (locale === "cs") return __cs.passkey_stale(inputs)
	return __en.passkey_stale(inputs)
});
/**
* | output |
* | --- |
* | "copied by your password manager" |
*
* @param {Passkey_SyncedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_synced = /** @type {((inputs?: Passkey_SyncedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_SyncedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_synced(inputs)
	if (locale === "cs") return __cs.passkey_synced(inputs)
	return __en.passkey_synced(inputs)
});
/**
* | output |
* | --- |
* | "Add a passkey" |
*
* @param {Passkey_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_title = /** @type {((inputs?: Passkey_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_title(inputs)
	if (locale === "cs") return __cs.passkey_title(inputs)
	return __en.passkey_title(inputs)
});
/**
* | output |
* | --- |
* | "This device made a kind of passkey that Kronaut doesn't accept. Use another device or an authenticator app." |
*
* @param {Passkey_UnsupportedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_unsupported = /** @type {((inputs?: Passkey_UnsupportedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_UnsupportedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_unsupported(inputs)
	if (locale === "cs") return __cs.passkey_unsupported(inputs)
	return __en.passkey_unsupported(inputs)
});
/**
* | output |
* | --- |
* | "last used {date}" |
*
* @param {Passkey_UsedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const passkey_used = /** @type {((inputs: Passkey_UsedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Passkey_UsedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.passkey_used(inputs)
	if (locale === "cs") return __cs.passkey_used(inputs)
	return __en.passkey_used(inputs)
});
/**
* | output |
* | --- |
* | "You are here as {email} now, so nothing was saved." |
*
* @param {Sign_Up_Address_ChangedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_address_changed = /** @type {((inputs: Sign_Up_Address_ChangedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_Address_ChangedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_address_changed(inputs)
	if (locale === "cs") return __cs.sign_up_address_changed(inputs)
	return __en.sign_up_address_changed(inputs)
});
/**
* | output |
* | --- |
* | "Back" |
*
* @param {Sign_Up_BackInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_back = /** @type {((inputs?: Sign_Up_BackInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_BackInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_back(inputs)
	if (locale === "cs") return __cs.sign_up_back(inputs)
	return __en.sign_up_back(inputs)
});
/**
* | output |
* | --- |
* | "You can't create an account here by yourself. Ask the person who runs this Kronaut." |
*
* @param {Sign_Up_ClosedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_closed = /** @type {((inputs?: Sign_Up_ClosedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_ClosedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_closed(inputs)
	if (locale === "cs") return __cs.sign_up_closed(inputs)
	return __en.sign_up_closed(inputs)
});
/**
* | output |
* | --- |
* | "Repeat the password" |
*
* @param {Sign_Up_ConfirmInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_confirm = /** @type {((inputs?: Sign_Up_ConfirmInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_ConfirmInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_confirm(inputs)
	if (locale === "cs") return __cs.sign_up_confirm(inputs)
	return __en.sign_up_confirm(inputs)
});
/**
* | output |
* | --- |
* | "Continue" |
*
* @param {Sign_Up_ContinueInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_continue = /** @type {((inputs?: Sign_Up_ContinueInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_ContinueInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_continue(inputs)
	if (locale === "cs") return __cs.sign_up_continue(inputs)
	return __en.sign_up_continue(inputs)
});
/**
* | output |
* | --- |
* | "Your account is ready" |
*
* @param {Sign_Up_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_done = /** @type {((inputs?: Sign_Up_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_done(inputs)
	if (locale === "cs") return __cs.sign_up_done(inputs)
	return __en.sign_up_done(inputs)
});
/**
* | output |
* | --- |
* | "You can protect it better now, so a stolen password isn't enough to get in. Or do it later in the settings, under Account." |
*
* @param {Sign_Up_Done_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_done_body = /** @type {((inputs?: Sign_Up_Done_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_Done_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_done_body(inputs)
	if (locale === "cs") return __cs.sign_up_done_body(inputs)
	return __en.sign_up_done_body(inputs)
});
/**
* | output |
* | --- |
* | "I already have an account" |
*
* @param {Sign_Up_Have_AccountInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_have_account = /** @type {((inputs?: Sign_Up_Have_AccountInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_Have_AccountInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_have_account(inputs)
	if (locale === "cs") return __cs.sign_up_have_account(inputs)
	return __en.sign_up_have_account(inputs)
});
/**
* | output |
* | --- |
* | "Sign in to another account" |
*
* @param {Sign_Up_Other_AccountInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_other_account = /** @type {((inputs?: Sign_Up_Other_AccountInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_Other_AccountInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_other_account(inputs)
	if (locale === "cs") return __cs.sign_up_other_account(inputs)
	return __en.sign_up_other_account(inputs)
});
/**
* | output |
* | --- |
* | "Password" |
*
* @param {Sign_Up_PasswordInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_password = /** @type {((inputs?: Sign_Up_PasswordInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_PasswordInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_password(inputs)
	if (locale === "cs") return __cs.sign_up_password(inputs)
	return __en.sign_up_password(inputs)
});
/**
* | output |
* | --- |
* | "Next time, sign in with {email} and this password." |
*
* @param {Sign_Up_Password_SubtitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_password_subtitle = /** @type {((inputs: Sign_Up_Password_SubtitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_Password_SubtitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_password_subtitle(inputs)
	if (locale === "cs") return __cs.sign_up_password_subtitle(inputs)
	return __en.sign_up_password_subtitle(inputs)
});
/**
* | output |
* | --- |
* | "Choose a password" |
*
* @param {Sign_Up_Password_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_password_title = /** @type {((inputs?: Sign_Up_Password_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_Password_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_password_title(inputs)
	if (locale === "cs") return __cs.sign_up_password_title(inputs)
	return __en.sign_up_password_title(inputs)
});
/**
* | output |
* | --- |
* | "Your account for {email} is waiting for you. Choose a password for it. Next time, sign in with this address and that password." |
*
* @param {Sign_Up_Ready_ForInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_ready_for = /** @type {((inputs: Sign_Up_Ready_ForInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_Ready_ForInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_ready_for(inputs)
	if (locale === "cs") return __cs.sign_up_ready_for(inputs)
	return __en.sign_up_ready_for(inputs)
});
/**
* | output |
* | --- |
* | "Save and continue" |
*
* @param {Sign_Up_Set_PasswordInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_set_password = /** @type {((inputs?: Sign_Up_Set_PasswordInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_Set_PasswordInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_set_password(inputs)
	if (locale === "cs") return __cs.sign_up_set_password(inputs)
	return __en.sign_up_set_password(inputs)
});
/**
* | output |
* | --- |
* | "Step {step} of {of}" |
*
* @param {Sign_Up_StepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_step = /** @type {((inputs: Sign_Up_StepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_StepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_step(inputs)
	if (locale === "cs") return __cs.sign_up_step(inputs)
	return __en.sign_up_step(inputs)
});
/**
* | output |
* | --- |
* | "Create my account" |
*
* @param {Sign_Up_SubmitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_submit = /** @type {((inputs?: Sign_Up_SubmitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_SubmitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_submit(inputs)
	if (locale === "cs") return __cs.sign_up_submit(inputs)
	return __en.sign_up_submit(inputs)
});
/**
* | output |
* | --- |
* | "Creating your account…" |
*
* @param {Sign_Up_SubmittingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_submitting = /** @type {((inputs?: Sign_Up_SubmittingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_SubmittingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_submitting(inputs)
	if (locale === "cs") return __cs.sign_up_submitting(inputs)
	return __en.sign_up_submitting(inputs)
});
/**
* | output |
* | --- |
* | "You came in as {email}. Set up your account in two short steps." |
*
* @param {Sign_Up_SubtitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_subtitle = /** @type {((inputs: Sign_Up_SubtitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_SubtitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_subtitle(inputs)
	if (locale === "cs") return __cs.sign_up_subtitle(inputs)
	return __en.sign_up_subtitle(inputs)
});
/**
* | output |
* | --- |
* | "{email} already has an account. Sign in with your password." |
*
* @param {Sign_Up_TakenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_taken = /** @type {((inputs: Sign_Up_TakenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_TakenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_taken(inputs)
	if (locale === "cs") return __cs.sign_up_taken(inputs)
	return __en.sign_up_taken(inputs)
});
/**
* | output |
* | --- |
* | "Welcome to Kronaut" |
*
* @param {Sign_Up_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_title = /** @type {((inputs?: Sign_Up_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_title(inputs)
	if (locale === "cs") return __cs.sign_up_title(inputs)
	return __en.sign_up_title(inputs)
});
/**
* | output |
* | --- |
* | "Name your workspace" |
*
* @param {Sign_Up_WorkspaceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_workspace = /** @type {((inputs?: Sign_Up_WorkspaceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_WorkspaceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_workspace(inputs)
	if (locale === "cs") return __cs.sign_up_workspace(inputs)
	return __en.sign_up_workspace(inputs)
});
/**
* | output |
* | --- |
* | "Your posts and channels live here. Use your company or your own name. You can't change it later." |
*
* @param {Sign_Up_Workspace_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_workspace_hint = /** @type {((inputs?: Sign_Up_Workspace_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_Workspace_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_workspace_hint(inputs)
	if (locale === "cs") return __cs.sign_up_workspace_hint(inputs)
	return __en.sign_up_workspace_hint(inputs)
});
/**
* | output |
* | --- |
* | "Use a name with 1 to {max} characters." |
*
* @param {Sign_Up_Workspace_RefusedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const sign_up_workspace_refused = /** @type {((inputs: Sign_Up_Workspace_RefusedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sign_Up_Workspace_RefusedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.sign_up_workspace_refused(inputs)
	if (locale === "cs") return __cs.sign_up_workspace_refused(inputs)
	return __en.sign_up_workspace_refused(inputs)
});