import { getLocale, experimentalStaticLocale } from "../runtime.js"

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{ count: NonNullable<unknown>, shown: NonNullable<unknown>, size: NonNullable<unknown> }} Storage_AmountInputs */
/** @typedef {{}} Storage_Amount_NoneInputs */
/** @typedef {{}} Storage_ChangedInputs */
/** @typedef {{}} Storage_ClearableInputs */
/** @typedef {{}} Storage_Clearable_HintInputs */
/** @typedef {{}} Storage_Clearing_HintInputs */
/** @typedef {{}} Storage_Clearing_SwitchInputs */
/** @typedef {{}} Storage_Clearing_TitleInputs */
/** @typedef {{}} Storage_DaysInputs */
/** @typedef {{}} Storage_Days_ChangeInputs */
/** @typedef {{ count: NonNullable<unknown>, shown: NonNullable<unknown>, size: NonNullable<unknown> }} Storage_Days_FewerInputs */
/** @typedef {{ count: NonNullable<unknown>, shown: NonNullable<unknown>, size: NonNullable<unknown> }} Storage_Days_Fewer_PausedInputs */
/** @typedef {{ max: NonNullable<unknown> }} Storage_Days_HintInputs */
/** @typedef {{ count: NonNullable<unknown> }} Storage_Days_NowInputs */
/** @typedef {{}} Storage_Days_SaveInputs */
/** @typedef {{}} Storage_Days_SavedInputs */
/** @typedef {{ max: NonNullable<unknown> }} Storage_Days_WrongInputs */
/** @typedef {{}} Storage_Files_TitleInputs */
/** @typedef {{}} Storage_Held_DamagedInputs */
/** @typedef {{}} Storage_Held_Damaged_HintInputs */
/** @typedef {{}} Storage_Held_In_UseInputs */
/** @typedef {{}} Storage_Held_In_Use_HintInputs */
/** @typedef {{}} Storage_Held_IntroInputs */
/** @typedef {{}} Storage_Held_KeptInputs */
/** @typedef {{}} Storage_Held_Kept_HintInputs */
/** @typedef {{}} Storage_Held_No_Published_PostInputs */
/** @typedef {{}} Storage_Held_No_Published_Post_HintInputs */
/** @typedef {{}} Storage_Held_RepeatsInputs */
/** @typedef {{}} Storage_Held_Repeats_HintInputs */
/** @typedef {{}} Storage_Held_Thumbnail_DamagedInputs */
/** @typedef {{}} Storage_Held_Thumbnail_Damaged_HintInputs */
/** @typedef {{}} Storage_Held_TitleInputs */
/** @typedef {{}} Storage_IntroInputs */
/** @typedef {{}} Storage_Managers_OnlyInputs */
/** @typedef {{ count: NonNullable<unknown>, shown: NonNullable<unknown> }} Storage_MoreInputs */
/** @typedef {{}} Storage_NextInputs */
/** @typedef {{}} Storage_Next_NoneInputs */
/** @typedef {{ date: NonNullable<unknown> }} Storage_Next_OnInputs */
/** @typedef {{}} Storage_Next_PausedInputs */
/** @typedef {{}} Storage_Next_SoonInputs */
/** @typedef {{}} Storage_Off_DoneInputs */
/** @typedef {{}} Storage_On_CancelInputs */
/** @typedef {{}} Storage_On_ConfirmInputs */
/** @typedef {{ count: NonNullable<unknown> }} Storage_On_DoneInputs */
/** @typedef {{}} Storage_On_GoneInputs */
/** @typedef {{ count: NonNullable<unknown>, shown: NonNullable<unknown>, size: NonNullable<unknown> }} Storage_On_NowInputs */
/** @typedef {{}} Storage_On_Now_NoneInputs */
/** @typedef {{}} Storage_On_Now_ReadingInputs */
/** @typedef {{}} Storage_On_Now_UnreadInputs */
/** @typedef {{}} Storage_On_StaysInputs */
/** @typedef {{}} Storage_On_TitleInputs */
/** @typedef {{}} Storage_On_WaitInputs */
/** @typedef {{}} Storage_On_Wait_PausedInputs */
/** @typedef {{}} Storage_PasswordInputs */
/** @typedef {{}} Storage_Restored_BodyInputs */
/** @typedef {{}} Storage_Restored_ConfirmInputs */
/** @typedef {{}} Storage_Restored_DoneInputs */
/** @typedef {{}} Storage_Restored_TitleInputs */
/** @typedef {{}} Storage_Saved_PausedInputs */
/** @typedef {{}} Storage_StoredInputs */
/** @typedef {{}} Storage_TitleInputs */
/** @typedef {{}} Storage_UnnamedInputs */
/** @typedef {{}} Workspace_Data_AddressesInputs */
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
* | "one" | "{shown} video, {size}" |
* | * | "{shown} videos, {size}" |
*
* @param {Storage_AmountInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_amount = /** @type {((inputs: Storage_AmountInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_AmountInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_amount(inputs)
	if (locale === "cs") return __cs.storage_amount(inputs)
	return __en.storage_amount(inputs)
});
/**
* | output |
* | --- |
* | "None" |
*
* @param {Storage_Amount_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_amount_none = /** @type {((inputs?: Storage_Amount_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Amount_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_amount_none(inputs)
	if (locale === "cs") return __cs.storage_amount_none(inputs)
	return __en.storage_amount_none(inputs)
});
/**
* | output |
* | --- |
* | "This setting was changed in the meantime, so nothing was saved. Check it and try again." |
*
* @param {Storage_ChangedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_changed = /** @type {((inputs?: Storage_ChangedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_ChangedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_changed(inputs)
	if (locale === "cs") return __cs.storage_changed(inputs)
	return __en.storage_changed(inputs)
});
/**
* | output |
* | --- |
* | "Not needed any more" |
*
* @param {Storage_ClearableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_clearable = /** @type {((inputs?: Storage_ClearableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_ClearableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_clearable(inputs)
	if (locale === "cs") return __cs.storage_clearable(inputs)
	return __en.storage_clearable(inputs)
});
/**
* | output |
* | --- |
* | "Every post with them is out on all its channels, and nobody chose to keep them." |
*
* @param {Storage_Clearable_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_clearable_hint = /** @type {((inputs?: Storage_Clearable_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Clearable_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_clearable_hint(inputs)
	if (locale === "cs") return __cs.storage_clearable_hint(inputs)
	return __en.storage_clearable_hint(inputs)
});
/**
* | output |
* | --- |
* | "Only the video file goes. The thumbnail, the post, its text and its links stay." |
*
* @param {Storage_Clearing_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_clearing_hint = /** @type {((inputs?: Storage_Clearing_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Clearing_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_clearing_hint(inputs)
	if (locale === "cs") return __cs.storage_clearing_hint(inputs)
	return __en.storage_clearing_hint(inputs)
});
/**
* | output |
* | --- |
* | "Delete video files after publishing" |
*
* @param {Storage_Clearing_SwitchInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_clearing_switch = /** @type {((inputs?: Storage_Clearing_SwitchInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Clearing_SwitchInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_clearing_switch(inputs)
	if (locale === "cs") return __cs.storage_clearing_switch(inputs)
	return __en.storage_clearing_switch(inputs)
});
/**
* | output |
* | --- |
* | "After publishing" |
*
* @param {Storage_Clearing_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_clearing_title = /** @type {((inputs?: Storage_Clearing_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Clearing_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_clearing_title(inputs)
	if (locale === "cs") return __cs.storage_clearing_title(inputs)
	return __en.storage_clearing_title(inputs)
});
/**
* | output |
* | --- |
* | "Days to wait" |
*
* @param {Storage_DaysInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_days = /** @type {((inputs?: Storage_DaysInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_DaysInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_days(inputs)
	if (locale === "cs") return __cs.storage_days(inputs)
	return __en.storage_days(inputs)
});
/**
* | output |
* | --- |
* | "After a change, nothing is deleted for 24 hours." |
*
* @param {Storage_Days_ChangeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_days_change = /** @type {((inputs?: Storage_Days_ChangeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Days_ChangeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_days_change(inputs)
	if (locale === "cs") return __cs.storage_days_change(inputs)
	return __en.storage_days_change(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "The days a video has waited already count. {shown} video isn't needed any more ({size}). If it has waited long enough for the new number, its file goes after..." |
* | * | "The days a video has waited already count. {shown} videos aren't needed any more ({size}). Those that have waited long enough for the new number lose their f..." |
*
* @param {Storage_Days_FewerInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_days_fewer = /** @type {((inputs: Storage_Days_FewerInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Days_FewerInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_days_fewer(inputs)
	if (locale === "cs") return __cs.storage_days_fewer(inputs)
	return __en.storage_days_fewer(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "The days a video has waited already count. {shown} video isn't needed any more ({size}). If it has waited long enough for the new number, its file goes 24 ho..." |
* | * | "The days a video has waited already count. {shown} videos aren't needed any more ({size}). Those that have waited long enough for the new number lose their f..." |
*
* @param {Storage_Days_Fewer_PausedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_days_fewer_paused = /** @type {((inputs: Storage_Days_Fewer_PausedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Days_Fewer_PausedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_days_fewer_paused(inputs)
	if (locale === "cs") return __cs.storage_days_fewer_paused(inputs)
	return __en.storage_days_fewer_paused(inputs)
});
/**
* | output |
* | --- |
* | "From 1 to {max}. The wait starts once every post with the video is out on all its channels." |
*
* @param {Storage_Days_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_days_hint = /** @type {((inputs: Storage_Days_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Days_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_days_hint(inputs)
	if (locale === "cs") return __cs.storage_days_hint(inputs)
	return __en.storage_days_hint(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "This is now set to {count} day." |
* | * | "This is now set to {count} days." |
*
* @param {Storage_Days_NowInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_days_now = /** @type {((inputs: Storage_Days_NowInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Days_NowInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_days_now(inputs)
	if (locale === "cs") return __cs.storage_days_now(inputs)
	return __en.storage_days_now(inputs)
});
/**
* | output |
* | --- |
* | "Save" |
*
* @param {Storage_Days_SaveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_days_save = /** @type {((inputs?: Storage_Days_SaveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Days_SaveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_days_save(inputs)
	if (locale === "cs") return __cs.storage_days_save(inputs)
	return __en.storage_days_save(inputs)
});
/**
* | output |
* | --- |
* | "The number of days is saved. Deleting is still paused." |
*
* @param {Storage_Days_SavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_days_saved = /** @type {((inputs?: Storage_Days_SavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Days_SavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_days_saved(inputs)
	if (locale === "cs") return __cs.storage_days_saved(inputs)
	return __en.storage_days_saved(inputs)
});
/**
* | output |
* | --- |
* | "Enter a whole number from 1 to {max}." |
*
* @param {Storage_Days_WrongInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_days_wrong = /** @type {((inputs: Storage_Days_WrongInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Days_WrongInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_days_wrong(inputs)
	if (locale === "cs") return __cs.storage_days_wrong(inputs)
	return __en.storage_days_wrong(inputs)
});
/**
* | output |
* | --- |
* | "Video files" |
*
* @param {Storage_Files_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_files_title = /** @type {((inputs?: Storage_Files_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Files_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_files_title(inputs)
	if (locale === "cs") return __cs.storage_files_title(inputs)
	return __en.storage_files_title(inputs)
});
/**
* | output |
* | --- |
* | "File damaged or missing" |
*
* @param {Storage_Held_DamagedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_held_damaged = /** @type {((inputs?: Storage_Held_DamagedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Held_DamagedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_held_damaged(inputs)
	if (locale === "cs") return __cs.storage_held_damaged(inputs)
	return __en.storage_held_damaged(inputs)
});
/**
* | output |
* | --- |
* | "The file comes back when you add it to a post again." |
*
* @param {Storage_Held_Damaged_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_held_damaged_hint = /** @type {((inputs?: Storage_Held_Damaged_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Held_Damaged_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_held_damaged_hint(inputs)
	if (locale === "cs") return __cs.storage_held_damaged_hint(inputs)
	return __en.storage_held_damaged_hint(inputs)
});
/**
* | output |
* | --- |
* | "Still used by a post" |
*
* @param {Storage_Held_In_UseInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_held_in_use = /** @type {((inputs?: Storage_Held_In_UseInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Held_In_UseInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_held_in_use(inputs)
	if (locale === "cs") return __cs.storage_held_in_use(inputs)
	return __en.storage_held_in_use(inputs)
});
/**
* | output |
* | --- |
* | "A draft, a scheduled post, or one that isn't out on all its channels. If it failed on a channel, send it again or cancel it under “Needs action”." |
*
* @param {Storage_Held_In_Use_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_held_in_use_hint = /** @type {((inputs?: Storage_Held_In_Use_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Held_In_Use_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_held_in_use_hint(inputs)
	if (locale === "cs") return __cs.storage_held_in_use_hint(inputs)
	return __en.storage_held_in_use_hint(inputs)
});
/**
* | output |
* | --- |
* | "These files aren't deleted as long as the reason holds." |
*
* @param {Storage_Held_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_held_intro = /** @type {((inputs?: Storage_Held_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Held_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_held_intro(inputs)
	if (locale === "cs") return __cs.storage_held_intro(inputs)
	return __en.storage_held_intro(inputs)
});
/**
* | output |
* | --- |
* | "Kept" |
*
* @param {Storage_Held_KeptInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_held_kept = /** @type {((inputs?: Storage_Held_KeptInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Held_KeptInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_held_kept(inputs)
	if (locale === "cs") return __cs.storage_held_kept(inputs)
	return __en.storage_held_kept(inputs)
});
/**
* | output |
* | --- |
* | "Someone chose “Keep”. To change that, open the video and choose “Don't keep”." |
*
* @param {Storage_Held_Kept_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_held_kept_hint = /** @type {((inputs?: Storage_Held_Kept_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Held_Kept_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_held_kept_hint(inputs)
	if (locale === "cs") return __cs.storage_held_kept_hint(inputs)
	return __en.storage_held_kept_hint(inputs)
});
/**
* | output |
* | --- |
* | "Not in any published post" |
*
* @param {Storage_Held_No_Published_PostInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_held_no_published_post = /** @type {((inputs?: Storage_Held_No_Published_PostInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Held_No_Published_PostInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_held_no_published_post(inputs)
	if (locale === "cs") return __cs.storage_held_no_published_post(inputs)
	return __en.storage_held_no_published_post(inputs)
});
/**
* | output |
* | --- |
* | "Either no post with them went out, or the one that did was deleted more than 30 days ago. If you don't need them, delete them in the library. A post that sti..." |
*
* @param {Storage_Held_No_Published_Post_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_held_no_published_post_hint = /** @type {((inputs?: Storage_Held_No_Published_Post_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Held_No_Published_Post_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_held_no_published_post_hint(inputs)
	if (locale === "cs") return __cs.storage_held_no_published_post_hint(inputs)
	return __en.storage_held_no_published_post_hint(inputs)
});
/**
* | output |
* | --- |
* | "In an evergreen post or a series" |
*
* @param {Storage_Held_RepeatsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_held_repeats = /** @type {((inputs?: Storage_Held_RepeatsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Held_RepeatsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_held_repeats(inputs)
	if (locale === "cs") return __cs.storage_held_repeats(inputs)
	return __en.storage_held_repeats(inputs)
});
/**
* | output |
* | --- |
* | "They go out again." |
*
* @param {Storage_Held_Repeats_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_held_repeats_hint = /** @type {((inputs?: Storage_Held_Repeats_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Held_Repeats_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_held_repeats_hint(inputs)
	if (locale === "cs") return __cs.storage_held_repeats_hint(inputs)
	return __en.storage_held_repeats_hint(inputs)
});
/**
* | output |
* | --- |
* | "Thumbnail damaged" |
*
* @param {Storage_Held_Thumbnail_DamagedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_held_thumbnail_damaged = /** @type {((inputs?: Storage_Held_Thumbnail_DamagedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Held_Thumbnail_DamagedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_held_thumbnail_damaged(inputs)
	if (locale === "cs") return __cs.storage_held_thumbnail_damaged(inputs)
	return __en.storage_held_thumbnail_damaged(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut makes a new thumbnail by itself first." |
*
* @param {Storage_Held_Thumbnail_Damaged_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_held_thumbnail_damaged_hint = /** @type {((inputs?: Storage_Held_Thumbnail_Damaged_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Held_Thumbnail_Damaged_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_held_thumbnail_damaged_hint(inputs)
	if (locale === "cs") return __cs.storage_held_thumbnail_damaged_hint(inputs)
	return __en.storage_held_thumbnail_damaged_hint(inputs)
});
/**
* | output |
* | --- |
* | "Videos that stay" |
*
* @param {Storage_Held_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_held_title = /** @type {((inputs?: Storage_Held_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Held_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_held_title(inputs)
	if (locale === "cs") return __cs.storage_held_title(inputs)
	return __en.storage_held_title(inputs)
});
/**
* | output |
* | --- |
* | "What your videos take up, and whether their files are deleted after publishing." |
*
* @param {Storage_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_intro = /** @type {((inputs?: Storage_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_intro(inputs)
	if (locale === "cs") return __cs.storage_intro(inputs)
	return __en.storage_intro(inputs)
});
/**
* | output |
* | --- |
* | "Only owners and admins can see and change this." |
*
* @param {Storage_Managers_OnlyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_managers_only = /** @type {((inputs?: Storage_Managers_OnlyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Managers_OnlyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_managers_only(inputs)
	if (locale === "cs") return __cs.storage_managers_only(inputs)
	return __en.storage_managers_only(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "and {shown} more" |
* | * | "and {shown} more" |
*
* @param {Storage_MoreInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_more = /** @type {((inputs: Storage_MoreInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_MoreInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_more(inputs)
	if (locale === "cs") return __cs.storage_more(inputs)
	return __en.storage_more(inputs)
});
/**
* | output |
* | --- |
* | "Next deletion" |
*
* @param {Storage_NextInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_next = /** @type {((inputs?: Storage_NextInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_NextInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_next(inputs)
	if (locale === "cs") return __cs.storage_next(inputs)
	return __en.storage_next(inputs)
});
/**
* | output |
* | --- |
* | "Nothing is waiting to be deleted" |
*
* @param {Storage_Next_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_next_none = /** @type {((inputs?: Storage_Next_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Next_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_next_none(inputs)
	if (locale === "cs") return __cs.storage_next_none(inputs)
	return __en.storage_next_none(inputs)
});
/**
* | output |
* | --- |
* | "{date} at the earliest" |
*
* @param {Storage_Next_OnInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_next_on = /** @type {((inputs: Storage_Next_OnInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Next_OnInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_next_on(inputs)
	if (locale === "cs") return __cs.storage_next_on(inputs)
	return __en.storage_next_on(inputs)
});
/**
* | output |
* | --- |
* | "Nothing is deleted while publishing is paused on this server" |
*
* @param {Storage_Next_PausedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_next_paused = /** @type {((inputs?: Storage_Next_PausedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Next_PausedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_next_paused(inputs)
	if (locale === "cs") return __cs.storage_next_paused(inputs)
	return __en.storage_next_paused(inputs)
});
/**
* | output |
* | --- |
* | "The date is set within an hour" |
*
* @param {Storage_Next_SoonInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_next_soon = /** @type {((inputs?: Storage_Next_SoonInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Next_SoonInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_next_soon(inputs)
	if (locale === "cs") return __cs.storage_next_soon(inputs)
	return __en.storage_next_soon(inputs)
});
/**
* | output |
* | --- |
* | "Video files aren't deleted any more" |
*
* @param {Storage_Off_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_off_done = /** @type {((inputs?: Storage_Off_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Off_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_off_done(inputs)
	if (locale === "cs") return __cs.storage_off_done(inputs)
	return __en.storage_off_done(inputs)
});
/**
* | output |
* | --- |
* | "Not now" |
*
* @param {Storage_On_CancelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_on_cancel = /** @type {((inputs?: Storage_On_CancelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_On_CancelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_on_cancel(inputs)
	if (locale === "cs") return __cs.storage_on_cancel(inputs)
	return __en.storage_on_cancel(inputs)
});
/**
* | output |
* | --- |
* | "Turn on" |
*
* @param {Storage_On_ConfirmInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_on_confirm = /** @type {((inputs?: Storage_On_ConfirmInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_On_ConfirmInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_on_confirm(inputs)
	if (locale === "cs") return __cs.storage_on_confirm(inputs)
	return __en.storage_on_confirm(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "Video files are now deleted {count} day after publishing" |
* | * | "Video files are now deleted {count} days after publishing" |
*
* @param {Storage_On_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_on_done = /** @type {((inputs: Storage_On_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_On_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_on_done(inputs)
	if (locale === "cs") return __cs.storage_on_done(inputs)
	return __en.storage_on_done(inputs)
});
/**
* | output |
* | --- |
* | "Deleted means gone. Kronaut can't bring a video file back, so download what you still want." |
*
* @param {Storage_On_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_on_gone = /** @type {((inputs?: Storage_On_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_On_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_on_gone(inputs)
	if (locale === "cs") return __cs.storage_on_gone(inputs)
	return __en.storage_on_gone(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "Right now {shown} video isn't needed any more ({size}). Its file goes first." |
* | * | "Right now {shown} videos aren't needed any more ({size}). Their files go first." |
*
* @param {Storage_On_NowInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_on_now = /** @type {((inputs: Storage_On_NowInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_On_NowInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_on_now(inputs)
	if (locale === "cs") return __cs.storage_on_now(inputs)
	return __en.storage_on_now(inputs)
});
/**
* | output |
* | --- |
* | "Right now there is no video whose file could be deleted." |
*
* @param {Storage_On_Now_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_on_now_none = /** @type {((inputs?: Storage_On_Now_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_On_Now_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_on_now_none(inputs)
	if (locale === "cs") return __cs.storage_on_now_none(inputs)
	return __en.storage_on_now_none(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut is counting the videos that aren't needed any more." |
*
* @param {Storage_On_Now_ReadingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_on_now_reading = /** @type {((inputs?: Storage_On_Now_ReadingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_On_Now_ReadingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_on_now_reading(inputs)
	if (locale === "cs") return __cs.storage_on_now_reading(inputs)
	return __en.storage_on_now_reading(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut couldn't count the videos that aren't needed any more, so it can't say here how many files go first." |
*
* @param {Storage_On_Now_UnreadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_on_now_unread = /** @type {((inputs?: Storage_On_Now_UnreadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_On_Now_UnreadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_on_now_unread(inputs)
	if (locale === "cs") return __cs.storage_on_now_unread(inputs)
	return __en.storage_on_now_unread(inputs)
});
/**
* | output |
* | --- |
* | "The thumbnail, the post, its text and its links stay. Videos in evergreen posts and running series aren't deleted, and in the media library you can keep sing..." |
*
* @param {Storage_On_StaysInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_on_stays = /** @type {((inputs?: Storage_On_StaysInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_On_StaysInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_on_stays(inputs)
	if (locale === "cs") return __cs.storage_on_stays(inputs)
	return __en.storage_on_stays(inputs)
});
/**
* | output |
* | --- |
* | "Delete video files after publishing?" |
*
* @param {Storage_On_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_on_title = /** @type {((inputs?: Storage_On_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_On_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_on_title(inputs)
	if (locale === "cs") return __cs.storage_on_title(inputs)
	return __en.storage_on_title(inputs)
});
/**
* | output |
* | --- |
* | "The days are counted from now, and nothing is deleted in the first 24 hours. The date is shown on the post and in the library beforehand." |
*
* @param {Storage_On_WaitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_on_wait = /** @type {((inputs?: Storage_On_WaitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_On_WaitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_on_wait(inputs)
	if (locale === "cs") return __cs.storage_on_wait(inputs)
	return __en.storage_on_wait(inputs)
});
/**
* | output |
* | --- |
* | "Publishing is paused on this server, so the days are counted only once it goes on. The date is shown on the post and in the library beforehand." |
*
* @param {Storage_On_Wait_PausedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_on_wait_paused = /** @type {((inputs?: Storage_On_Wait_PausedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_On_Wait_PausedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_on_wait_paused(inputs)
	if (locale === "cs") return __cs.storage_on_wait_paused(inputs)
	return __en.storage_on_wait_paused(inputs)
});
/**
* | output |
* | --- |
* | "Deleting video files needs your password." |
*
* @param {Storage_PasswordInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_password = /** @type {((inputs?: Storage_PasswordInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_PasswordInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_password(inputs)
	if (locale === "cs") return __cs.storage_password(inputs)
	return __en.storage_password(inputs)
});
/**
* | output |
* | --- |
* | "This server was restored from a backup. The backup doesn't know which videos someone chose to keep since then, or whether this setting was turned off. Check ..." |
*
* @param {Storage_Restored_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_restored_body = /** @type {((inputs?: Storage_Restored_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Restored_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_restored_body(inputs)
	if (locale === "cs") return __cs.storage_restored_body(inputs)
	return __en.storage_restored_body(inputs)
});
/**
* | output |
* | --- |
* | "Go on deleting" |
*
* @param {Storage_Restored_ConfirmInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_restored_confirm = /** @type {((inputs?: Storage_Restored_ConfirmInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Restored_ConfirmInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_restored_confirm(inputs)
	if (locale === "cs") return __cs.storage_restored_confirm(inputs)
	return __en.storage_restored_confirm(inputs)
});
/**
* | output |
* | --- |
* | "Deleting goes on, and every wait starts from the beginning" |
*
* @param {Storage_Restored_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_restored_done = /** @type {((inputs?: Storage_Restored_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Restored_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_restored_done(inputs)
	if (locale === "cs") return __cs.storage_restored_done(inputs)
	return __en.storage_restored_done(inputs)
});
/**
* | output |
* | --- |
* | "Deleting is paused after a restore" |
*
* @param {Storage_Restored_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_restored_title = /** @type {((inputs?: Storage_Restored_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Restored_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_restored_title(inputs)
	if (locale === "cs") return __cs.storage_restored_title(inputs)
	return __en.storage_restored_title(inputs)
});
/**
* | output |
* | --- |
* | "Saved. Nothing is deleted while publishing is paused on this server." |
*
* @param {Storage_Saved_PausedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_saved_paused = /** @type {((inputs?: Storage_Saved_PausedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_Saved_PausedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_saved_paused(inputs)
	if (locale === "cs") return __cs.storage_saved_paused(inputs)
	return __en.storage_saved_paused(inputs)
});
/**
* | output |
* | --- |
* | "Stored now" |
*
* @param {Storage_StoredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_stored = /** @type {((inputs?: Storage_StoredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_StoredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_stored(inputs)
	if (locale === "cs") return __cs.storage_stored(inputs)
	return __en.storage_stored(inputs)
});
/**
* | output |
* | --- |
* | "Storage" |
*
* @param {Storage_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_title = /** @type {((inputs?: Storage_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_title(inputs)
	if (locale === "cs") return __cs.storage_title(inputs)
	return __en.storage_title(inputs)
});
/**
* | output |
* | --- |
* | "Video without a name" |
*
* @param {Storage_UnnamedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const storage_unnamed = /** @type {((inputs?: Storage_UnnamedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Storage_UnnamedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.storage_unnamed(inputs)
	if (locale === "cs") return __cs.storage_unnamed(inputs)
	return __en.storage_unnamed(inputs)
});
/**
* | output |
* | --- |
* | "The addresses of webhooks and feeds go in as they were entered. Such an address can contain a token." |
*
* @param {Workspace_Data_AddressesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_data_addresses = /** @type {((inputs?: Workspace_Data_AddressesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Data_AddressesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_data_addresses(inputs)
	if (locale === "cs") return __cs.workspace_data_addresses(inputs)
	return __en.workspace_data_addresses(inputs)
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
* | "When it is ready, every owner gets an email, if this server can send email. The file is deleted after 3 days, or earlier: when a newer export is ready, or wh..." |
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