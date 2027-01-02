import { getLocale, experimentalStaticLocale } from "../runtime.js"

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{ email: NonNullable<unknown> }} Admin_Without_AccountInputs */
/** @typedef {{}} Archive_ChangedInputs */
/** @typedef {{}} Archive_CorruptInputs */
/** @typedef {{}} Archive_Dump_FirstInputs */
/** @typedef {{}} Archive_IncompleteInputs */
/** @typedef {{}} Archive_Manifest_LastInputs */
/** @typedef {{}} Archive_Media_MismatchInputs */
/** @typedef {{}} Archive_Missing_DumpInputs */
/** @typedef {{}} Archive_Missing_ManifestInputs */
/** @typedef {{}} Archive_Non_RegularInputs */
/** @typedef {{}} Archive_Not_FileInputs */
/** @typedef {{}} Archive_Outside_WhitelistInputs */
/** @typedef {{}} Archive_Repeats_DumpInputs */
/** @typedef {{}} Archive_Repeats_MediaInputs */
/** @typedef {{}} Archive_UndecryptableInputs */
/** @typedef {{}} Archive_UnopenableInputs */
/** @typedef {{ file: NonNullable<unknown>, count: NonNullable<unknown> }} Backup_Copies_UnsafeInputs */
/** @typedef {{}} Backup_Lock_LostInputs */
/** @typedef {{}} Backup_ModeInputs */
/** @typedef {{ needed: NonNullable<unknown>, free: NonNullable<unknown> }} Backup_No_RoomInputs */
/** @typedef {{}} Backup_RunningInputs */
/** @typedef {{}} Backup_Time_InvalidInputs */
/** @typedef {{}} Bluesky_Client_IdInputs */
/** @typedef {{}} Bot_Token_Stdin_LinesInputs */
/** @typedef {{}} Broker_Review_IncompleteInputs */
/** @typedef {{}} Broker_Review_Own_AppsInputs */
/** @typedef {{}} Broker_Review_Server_AppsInputs */
/** @typedef {{}} Broker_Review_ShortenersInputs */
/** @typedef {{}} Broker_Review_WebhooksInputs */
/** @typedef {{ provider: NonNullable<unknown>, id: NonNullable<unknown> }} Channel_Delete_DoneInputs */
/** @typedef {{ provider: NonNullable<unknown>, id: NonNullable<unknown> }} Channel_Delete_PlanInputs */
/** @typedef {{ prefix: NonNullable<unknown> }} Channel_Id_InvalidInputs */
/** @typedef {{}} Channel_ModeInputs */
/** @typedef {{}} Channel_NoneInputs */
/** @typedef {{ provider: NonNullable<unknown> }} Channel_Not_Of_MetaInputs */
/** @typedef {{}} Client_Id_TakenInputs */
/** @typedef {{}} Config_ErrorInputs */
/** @typedef {{}} Db_Url_InvalidInputs */
/** @typedef {{}} Db_Url_PasswordInputs */
/** @typedef {{ id: NonNullable<unknown>, date: NonNullable<unknown> }} Deletions_AfterInputs */
/** @typedef {{}} Deletions_BackInputs */
/** @typedef {{ id: NonNullable<unknown>, date: NonNullable<unknown> }} Deletions_Back_DeletedInputs */
/** @typedef {{ id: NonNullable<unknown>, date: NonNullable<unknown> }} Deletions_Back_RequestedInputs */
/** @typedef {{ id: NonNullable<unknown>, provider: NonNullable<unknown>, workspaceId: NonNullable<unknown>, date: NonNullable<unknown> }} Deletions_ChannelInputs */
/** @typedef {{}} Deletions_Channel_OldInputs */
/** @typedef {{}} Deletions_Channel_ReconnectedInputs */
/** @typedef {{}} Deletions_Channel_Reconnected_OldInputs */
/** @typedef {{}} Deletions_ChannelsInputs */
/** @typedef {{}} Deletions_ClosedInputs */
/** @typedef {{ path: NonNullable<unknown> }} Deletions_File_UnreadableInputs */
/** @typedef {{ path: NonNullable<unknown>, line: NonNullable<unknown> }} Deletions_Line_UnreadableInputs */
/** @typedef {{ file: NonNullable<unknown> }} Deletions_Log_IncompleteInputs */
/** @typedef {{}} Deletions_ModeInputs */
/** @typedef {{}} Deletions_ReceiptsInputs */
/** @typedef {{}} Deletions_RepeatInputs */
/** @typedef {{ address: NonNullable<unknown>, id: NonNullable<unknown>, date: NonNullable<unknown> }} Deletions_ReviewerInputs */
/** @typedef {{}} Deletions_Reviewer_ClosedInputs */
/** @typedef {{}} Deletions_ReviewersInputs */
/** @typedef {{}} Deletions_Since_InvalidInputs */
/** @typedef {{}} Deletions_UnconfirmedInputs */
/** @typedef {{}} Deletions_UndoneInputs */
/** @typedef {{}} Email_InvalidInputs */
/** @typedef {{}} Expected_One_ArchiveInputs */
/** @typedef {{}} Expected_One_EmailInputs */
/** @typedef {{}} Expected_One_ProviderInputs */
/** @typedef {{}} Expected_Review_ArgsInputs */
/** @typedef {{}} Factor_ClearedInputs */
/** @typedef {{}} Factor_GuessedInputs */
/** @typedef {{}} Factor_Link_FailedInputs */
/** @typedef {{}} Factor_Link_HintInputs */
/** @typedef {{}} Factor_Mail_FailedInputs */
/** @typedef {{}} First_Password_MailInputs */
/** @typedef {{}} Identity_EmptyInputs */
/** @typedef {{}} Identity_InvalidInputs */
/** @typedef {{}} Identity_UnreadableInputs */
/** @typedef {{ epoch: NonNullable<unknown> }} Import_DoneInputs */
/** @typedef {{ count: NonNullable<unknown> }} Import_Media_SkippedInputs */
/** @typedef {{}} Import_NextInputs */
/** @typedef {{}} Key_ActiveInputs */
/** @typedef {{ kid: NonNullable<unknown> }} Key_In_UseInputs */
/** @typedef {{}} Key_Not_FoundInputs */
/** @typedef {{ status: NonNullable<unknown> }} Key_Not_NextInputs */
/** @typedef {{ count: NonNullable<unknown>, kid: NonNullable<unknown> }} Key_Recently_RetiredInputs */
/** @typedef {{ count: NonNullable<unknown>, versions: NonNullable<unknown> }} Keyring_MissingInputs */
/** @typedef {{}} List_NoneInputs */
/** @typedef {{ option: NonNullable<unknown>, locales: NonNullable<unknown> }} Locale_InvalidInputs */
/** @typedef {{}} Manifest_Invalid_JsonInputs */
/** @typedef {{}} Manifest_Too_LargeInputs */
/** @typedef {{ format: NonNullable<unknown> }} Manifest_Wrong_FormatInputs */
/** @typedef {{ count: NonNullable<unknown>, total: NonNullable<unknown> }} Media_Copies_DamagedInputs */
/** @typedef {{ epoch: NonNullable<unknown>, reason: NonNullable<unknown> }} Media_Copy_FailedInputs */
/** @typedef {{}} Media_List_InvalidInputs */
/** @typedef {{}} Never_StartedInputs */
/** @typedef {{}} No_MigrationsInputs */
/** @typedef {{}} No_SchemaInputs */
/** @typedef {{ option: NonNullable<unknown> }} Option_EmptyInputs */
/** @typedef {{ option: NonNullable<unknown> }} Option_RequiredInputs */
/** @typedef {{ count: NonNullable<unknown>, option: NonNullable<unknown> }} Option_Too_LongInputs */
/** @typedef {{}} Output_ExistsInputs */
/** @typedef {{}} Owner_Options_RequiredInputs */
/** @typedef {{}} Partial_ExistsInputs */
/** @typedef {{ provider: NonNullable<unknown>, list: NonNullable<unknown> }} Provider_App_ChooseInputs */
/** @typedef {{ provider: NonNullable<unknown>, id: NonNullable<unknown>, clientId: NonNullable<unknown> }} Provider_App_ExistsInputs */
/** @typedef {{ provider: NonNullable<unknown>, clientId: NonNullable<unknown> }} Provider_App_In_UseInputs */
/** @typedef {{ provider: NonNullable<unknown> }} Provider_App_MissingInputs */
/** @typedef {{ provider: NonNullable<unknown> }} Provider_App_NoneInputs */
/** @typedef {{}} Provider_App_Not_FoundInputs */
/** @typedef {{ provider: NonNullable<unknown>, clientId: NonNullable<unknown> }} Provider_App_OffInputs */
/** @typedef {{ provider: NonNullable<unknown>, clientId: NonNullable<unknown> }} Provider_App_SecondInputs */
/** @typedef {{}} Provider_UnsupportedInputs */
/** @typedef {{ provider: NonNullable<unknown> }} Provider_Without_SecretInputs */
/** @typedef {{}} Release_AgainInputs */
/** @typedef {{}} Release_Marked_CopyInputs */
/** @typedef {{}} Release_Needs_MigrateInputs */
/** @typedef {{}} Restore_Check_PeopleInputs */
/** @typedef {{ file: NonNullable<unknown>, date: NonNullable<unknown> }} Restore_DeletionsInputs */
/** @typedef {{}} Restore_Needs_MigrateInputs */
/** @typedef {{}} Restored_No_StateInputs */
/** @typedef {{ reason: NonNullable<unknown> }} Restored_UnreadInputs */
/** @typedef {{}} Review_State_InvalidInputs */
/** @typedef {{}} Secret_Stdin_EmptyInputs */
/** @typedef {{}} Secret_Stdin_LinesInputs */
/** @typedef {{}} Secret_Stdin_TtyInputs */
/** @typedef {{}} Setup_Link_Has_FactorInputs */
/** @typedef {{}} Setup_Link_No_PasswordInputs */
/** @typedef {{ pattern: NonNullable<unknown> }} Slug_InvalidInputs */
/** @typedef {{}} Slug_UnderivableInputs */
/** @typedef {{}} Target_Db_Not_EmptyInputs */
/** @typedef {{}} Target_Media_Not_EmptyInputs */
/** @typedef {{ option: NonNullable<unknown> }} Timezone_InvalidInputs */
/** @typedef {{ tool: NonNullable<unknown> }} Tool_FailedInputs */
/** @typedef {{ tool: NonNullable<unknown> }} Tool_MissingInputs */
/** @typedef {{ tool: NonNullable<unknown> }} Tool_Stopped_ReadingInputs */
/** @typedef {{ tool: NonNullable<unknown>, major: NonNullable<unknown>, found: NonNullable<unknown> }} Tool_VersionInputs */
/** @typedef {{ tool: NonNullable<unknown>, major: NonNullable<unknown> }} Tool_Version_UnknownInputs */
/** @typedef {{}} Unexpected_ErrorInputs */
/** @typedef {{}} Unknown_CommandInputs */
/** @typedef {{}} Unknown_Key_CommandInputs */
/** @typedef {{}} Unknown_Provider_App_CommandInputs */
/** @typedef {{}} Unknown_User_CommandInputs */
/** @typedef {{}} Usage_App_Secret_StdinInputs */
/** @typedef {{}} Usage_Bot_Token_StdinInputs */
/** @typedef {{}} Usage_Client_Secret_StdinInputs */
/** @typedef {{}} Usage_Replace_Secret_StdinInputs */
/** @typedef {{}} Usage_TitleInputs */
/** @typedef {{}} User_Email_TakenInputs */
/** @typedef {{}} User_Not_FoundInputs */
/** @typedef {{ name: NonNullable<unknown>, date: NonNullable<unknown>, id: NonNullable<unknown> }} Workspace_Delete_DoneInputs */
/** @typedef {{ name: NonNullable<unknown>, id: NonNullable<unknown>, date: NonNullable<unknown> }} Workspace_Delete_PlanInputs */
/** @typedef {{}} Workspace_Export_RunningInputs */
/** @typedef {{ prefix: NonNullable<unknown> }} Workspace_Id_InvalidInputs */
/** @typedef {{}} Workspace_ModeInputs */
/** @typedef {{}} Workspace_No_OwnerInputs */
/** @typedef {{}} Workspace_Not_ClosedInputs */
/** @typedef {{}} Workspace_Not_OpenInputs */
/** @typedef {{}} Workspace_Slug_TakenInputs */
/** @typedef {{ name: NonNullable<unknown>, posts: NonNullable<unknown>, evergreen: NonNullable<unknown> }} Workspace_Undo_DoneInputs */
/** @typedef {{ name: NonNullable<unknown>, id: NonNullable<unknown> }} Workspace_Undo_PlanInputs */
/** @typedef {{}} Workspace_Undo_Too_LateInputs */
/** @typedef {{}} Wrong_Argument_CountInputs */
import * as __en from "./en.js"
import * as __sk from "./sk.js"
import * as __cs from "./cs.js"
/**
* | output |
* | --- |
* | "no account: {email}" |
*
* @param {Admin_Without_AccountInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const admin_without_account = /** @type {((inputs: Admin_Without_AccountInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Admin_Without_AccountInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.admin_without_account(inputs)
	if (locale === "cs") return __cs.admin_without_account(inputs)
	return __en.admin_without_account(inputs)
});
/**
* | output |
* | --- |
* | "the archive changed while it was being imported" |
*
* @param {Archive_ChangedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const archive_changed = /** @type {((inputs?: Archive_ChangedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Archive_ChangedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.archive_changed(inputs)
	if (locale === "cs") return __cs.archive_changed(inputs)
	return __en.archive_changed(inputs)
});
/**
* | output |
* | --- |
* | "the archive is corrupt or truncated" |
*
* @param {Archive_CorruptInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const archive_corrupt = /** @type {((inputs?: Archive_CorruptInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Archive_CorruptInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.archive_corrupt(inputs)
	if (locale === "cs") return __cs.archive_corrupt(inputs)
	return __en.archive_corrupt(inputs)
});
/**
* | output |
* | --- |
* | "db.dump must be the first entry" |
*
* @param {Archive_Dump_FirstInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const archive_dump_first = /** @type {((inputs?: Archive_Dump_FirstInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Archive_Dump_FirstInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.archive_dump_first(inputs)
	if (locale === "cs") return __cs.archive_dump_first(inputs)
	return __en.archive_dump_first(inputs)
});
/**
* | output |
* | --- |
* | "archive is missing db.dump or manifest.json" |
*
* @param {Archive_IncompleteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const archive_incomplete = /** @type {((inputs?: Archive_IncompleteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Archive_IncompleteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.archive_incomplete(inputs)
	if (locale === "cs") return __cs.archive_incomplete(inputs)
	return __en.archive_incomplete(inputs)
});
/**
* | output |
* | --- |
* | "manifest.json must be the last entry" |
*
* @param {Archive_Manifest_LastInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const archive_manifest_last = /** @type {((inputs?: Archive_Manifest_LastInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Archive_Manifest_LastInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.archive_manifest_last(inputs)
	if (locale === "cs") return __cs.archive_manifest_last(inputs)
	return __en.archive_manifest_last(inputs)
});
/**
* | output |
* | --- |
* | "the media entries do not match the manifest" |
*
* @param {Archive_Media_MismatchInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const archive_media_mismatch = /** @type {((inputs?: Archive_Media_MismatchInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Archive_Media_MismatchInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.archive_media_mismatch(inputs)
	if (locale === "cs") return __cs.archive_media_mismatch(inputs)
	return __en.archive_media_mismatch(inputs)
});
/**
* | output |
* | --- |
* | "archive is missing db.dump" |
*
* @param {Archive_Missing_DumpInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const archive_missing_dump = /** @type {((inputs?: Archive_Missing_DumpInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Archive_Missing_DumpInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.archive_missing_dump(inputs)
	if (locale === "cs") return __cs.archive_missing_dump(inputs)
	return __en.archive_missing_dump(inputs)
});
/**
* | output |
* | --- |
* | "archive is missing manifest.json" |
*
* @param {Archive_Missing_ManifestInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const archive_missing_manifest = /** @type {((inputs?: Archive_Missing_ManifestInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Archive_Missing_ManifestInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.archive_missing_manifest(inputs)
	if (locale === "cs") return __cs.archive_missing_manifest(inputs)
	return __en.archive_missing_manifest(inputs)
});
/**
* | output |
* | --- |
* | "archive holds a non-regular entry" |
*
* @param {Archive_Non_RegularInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const archive_non_regular = /** @type {((inputs?: Archive_Non_RegularInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Archive_Non_RegularInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.archive_non_regular(inputs)
	if (locale === "cs") return __cs.archive_non_regular(inputs)
	return __en.archive_non_regular(inputs)
});
/**
* | output |
* | --- |
* | "the archive is not a regular file" |
*
* @param {Archive_Not_FileInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const archive_not_file = /** @type {((inputs?: Archive_Not_FileInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Archive_Not_FileInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.archive_not_file(inputs)
	if (locale === "cs") return __cs.archive_not_file(inputs)
	return __en.archive_not_file(inputs)
});
/**
* | output |
* | --- |
* | "archive holds an entry outside the whitelist" |
*
* @param {Archive_Outside_WhitelistInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const archive_outside_whitelist = /** @type {((inputs?: Archive_Outside_WhitelistInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Archive_Outside_WhitelistInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.archive_outside_whitelist(inputs)
	if (locale === "cs") return __cs.archive_outside_whitelist(inputs)
	return __en.archive_outside_whitelist(inputs)
});
/**
* | output |
* | --- |
* | "archive repeats db.dump" |
*
* @param {Archive_Repeats_DumpInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const archive_repeats_dump = /** @type {((inputs?: Archive_Repeats_DumpInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Archive_Repeats_DumpInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.archive_repeats_dump(inputs)
	if (locale === "cs") return __cs.archive_repeats_dump(inputs)
	return __en.archive_repeats_dump(inputs)
});
/**
* | output |
* | --- |
* | "archive repeats a media entry" |
*
* @param {Archive_Repeats_MediaInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const archive_repeats_media = /** @type {((inputs?: Archive_Repeats_MediaInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Archive_Repeats_MediaInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.archive_repeats_media(inputs)
	if (locale === "cs") return __cs.archive_repeats_media(inputs)
	return __en.archive_repeats_media(inputs)
});
/**
* | output |
* | --- |
* | "cannot decrypt the archive: wrong identity or not an age file" |
*
* @param {Archive_UndecryptableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const archive_undecryptable = /** @type {((inputs?: Archive_UndecryptableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Archive_UndecryptableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.archive_undecryptable(inputs)
	if (locale === "cs") return __cs.archive_undecryptable(inputs)
	return __en.archive_undecryptable(inputs)
});
/**
* | output |
* | --- |
* | "cannot open the archive file" |
*
* @param {Archive_UnopenableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const archive_unopenable = /** @type {((inputs?: Archive_UnopenableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Archive_UnopenableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.archive_unopenable(inputs)
	if (locale === "cs") return __cs.archive_unopenable(inputs)
	return __en.archive_unopenable(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "the backup {file} was made, but the copy of {count} media file may be damaged or missing. The log names the file; check the disk and the free space in the ba..." |
* | * | "the backup {file} was made, but the copies of {count} media files may be damaged or missing. The log names the files; check the disk and the free space in th..." |
*
* @param {Backup_Copies_UnsafeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const backup_copies_unsafe = /** @type {((inputs: Backup_Copies_UnsafeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Backup_Copies_UnsafeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.backup_copies_unsafe(inputs)
	if (locale === "cs") return __cs.backup_copies_unsafe(inputs)
	return __en.backup_copies_unsafe(inputs)
});
/**
* | output |
* | --- |
* | "the connection to the database was lost, so another backup may have started; run it again" |
*
* @param {Backup_Lock_LostInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const backup_lock_lost = /** @type {((inputs?: Backup_Lock_LostInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Backup_Lock_LostInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.backup_lock_lost(inputs)
	if (locale === "cs") return __cs.backup_lock_lost(inputs)
	return __en.backup_lock_lost(inputs)
});
/**
* | output |
* | --- |
* | "expected `backup run` or `backup schedule`" |
*
* @param {Backup_ModeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const backup_mode = /** @type {((inputs?: Backup_ModeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Backup_ModeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.backup_mode(inputs)
	if (locale === "cs") return __cs.backup_mode(inputs)
	return __en.backup_mode(inputs)
});
/**
* | output |
* | --- |
* | "not enough free disk space for this backup: it needs {needed} with the reserve, and {free} are free. Nothing was changed; free some space and run it again" |
*
* @param {Backup_No_RoomInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const backup_no_room = /** @type {((inputs: Backup_No_RoomInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Backup_No_RoomInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.backup_no_room(inputs)
	if (locale === "cs") return __cs.backup_no_room(inputs)
	return __en.backup_no_room(inputs)
});
/**
* | output |
* | --- |
* | "another backup or an import is still running; try again when it is done" |
*
* @param {Backup_RunningInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const backup_running = /** @type {((inputs?: Backup_RunningInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Backup_RunningInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.backup_running(inputs)
	if (locale === "cs") return __cs.backup_running(inputs)
	return __en.backup_running(inputs)
});
/**
* | output |
* | --- |
* | "KRONAUT_BACKUP_TIME must be HH:MM (24-hour)" |
*
* @param {Backup_Time_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const backup_time_invalid = /** @type {((inputs?: Backup_Time_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Backup_Time_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.backup_time_invalid(inputs)
	if (locale === "cs") return __cs.backup_time_invalid(inputs)
	return __en.backup_time_invalid(inputs)
});
/**
* | output |
* | --- |
* | "bluesky takes no --client-id" |
*
* @param {Bluesky_Client_IdInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const bluesky_client_id = /** @type {((inputs?: Bluesky_Client_IdInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Bluesky_Client_IdInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.bluesky_client_id(inputs)
	if (locale === "cs") return __cs.bluesky_client_id(inputs)
	return __en.bluesky_client_id(inputs)
});
/**
* | output |
* | --- |
* | "pipe the client secret and the bot token on stdin, one per line" |
*
* @param {Bot_Token_Stdin_LinesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const bot_token_stdin_lines = /** @type {((inputs?: Bot_Token_Stdin_LinesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Bot_Token_Stdin_LinesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.bot_token_stdin_lines(inputs)
	if (locale === "cs") return __cs.bot_token_stdin_lines(inputs)
	return __en.bot_token_stdin_lines(inputs)
});
/**
* | output |
* | --- |
* | "some workspaces could not be read, so the list above is incomplete; the lines before it say which" |
*
* @param {Broker_Review_IncompleteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const broker_review_incomplete = /** @type {((inputs?: Broker_Review_IncompleteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Broker_Review_IncompleteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.broker_review_incomplete(inputs)
	if (locale === "cs") return __cs.broker_review_incomplete(inputs)
	return __en.broker_review_incomplete(inputs)
});
/**
* | output |
* | --- |
* | "Own apps of workspaces:" |
*
* @param {Broker_Review_Own_AppsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const broker_review_own_apps = /** @type {((inputs?: Broker_Review_Own_AppsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Broker_Review_Own_AppsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.broker_review_own_apps(inputs)
	if (locale === "cs") return __cs.broker_review_own_apps(inputs)
	return __en.broker_review_own_apps(inputs)
});
/**
* | output |
* | --- |
* | "Server apps:" |
*
* @param {Broker_Review_Server_AppsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const broker_review_server_apps = /** @type {((inputs?: Broker_Review_Server_AppsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Broker_Review_Server_AppsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.broker_review_server_apps(inputs)
	if (locale === "cs") return __cs.broker_review_server_apps(inputs)
	return __en.broker_review_server_apps(inputs)
});
/**
* | output |
* | --- |
* | "Link shorteners, by the address their key goes to:" |
*
* @param {Broker_Review_ShortenersInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const broker_review_shorteners = /** @type {((inputs?: Broker_Review_ShortenersInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Broker_Review_ShortenersInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.broker_review_shorteners(inputs)
	if (locale === "cs") return __cs.broker_review_shorteners(inputs)
	return __en.broker_review_shorteners(inputs)
});
/**
* | output |
* | --- |
* | "Webhooks, by the server they go to (Settings → Webhooks shows the whole address):" |
*
* @param {Broker_Review_WebhooksInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const broker_review_webhooks = /** @type {((inputs?: Broker_Review_WebhooksInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Broker_Review_WebhooksInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.broker_review_webhooks(inputs)
	if (locale === "cs") return __cs.broker_review_webhooks(inputs)
	return __en.broker_review_webhooks(inputs)
});
/**
* | output |
* | --- |
* | "the server now deletes what it holds from {provider} about channel {id}. `kronaut deletions list` no longer names the channel once that is done." |
*
* @param {Channel_Delete_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channel_delete_done = /** @type {((inputs: Channel_Delete_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channel_Delete_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channel_delete_done(inputs)
	if (locale === "cs") return __cs.channel_delete_done(inputs)
	return __en.channel_delete_done(inputs)
});
/**
* | output |
* | --- |
* | "this would delete what Kronaut holds from {provider} about channel {id}: its tokens, name, numbers and links to posts. The channel is disconnected, the posts..." |
*
* @param {Channel_Delete_PlanInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channel_delete_plan = /** @type {((inputs: Channel_Delete_PlanInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channel_Delete_PlanInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channel_delete_plan(inputs)
	if (locale === "cs") return __cs.channel_delete_plan(inputs)
	return __en.channel_delete_plan(inputs)
});
/**
* | output |
* | --- |
* | "the channel id must be a UUID or start with {prefix}" |
*
* @param {Channel_Id_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channel_id_invalid = /** @type {((inputs: Channel_Id_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channel_Id_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channel_id_invalid(inputs)
	if (locale === "cs") return __cs.channel_id_invalid(inputs)
	return __en.channel_id_invalid(inputs)
});
/**
* | output |
* | --- |
* | "expected `channel delete-data`" |
*
* @param {Channel_ModeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channel_mode = /** @type {((inputs?: Channel_ModeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channel_ModeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channel_mode(inputs)
	if (locale === "cs") return __cs.channel_mode(inputs)
	return __en.channel_mode(inputs)
});
/**
* | output |
* | --- |
* | "this workspace has no channel with this id" |
*
* @param {Channel_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channel_none = /** @type {((inputs?: Channel_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channel_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channel_none(inputs)
	if (locale === "cs") return __cs.channel_none(inputs)
	return __en.channel_none(inputs)
});
/**
* | output |
* | --- |
* | "this empties a channel of Meta's networks again, and {provider} is not one of them" |
*
* @param {Channel_Not_Of_MetaInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channel_not_of_meta = /** @type {((inputs: Channel_Not_Of_MetaInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channel_Not_Of_MetaInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channel_not_of_meta(inputs)
	if (locale === "cs") return __cs.channel_not_of_meta(inputs)
	return __en.channel_not_of_meta(inputs)
});
/**
* | output |
* | --- |
* | "a workspace on this server already uses this client id for its own app" |
*
* @param {Client_Id_TakenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const client_id_taken = /** @type {((inputs?: Client_Id_TakenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Client_Id_TakenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.client_id_taken(inputs)
	if (locale === "cs") return __cs.client_id_taken(inputs)
	return __en.client_id_taken(inputs)
});
/**
* | output |
* | --- |
* | "configuration error" |
*
* @param {Config_ErrorInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const config_error = /** @type {((inputs?: Config_ErrorInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Config_ErrorInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.config_error(inputs)
	if (locale === "cs") return __cs.config_error(inputs)
	return __en.config_error(inputs)
});
/**
* | output |
* | --- |
* | "the database URL is not a valid postgres:// URL" |
*
* @param {Db_Url_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const db_url_invalid = /** @type {((inputs?: Db_Url_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Db_Url_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.db_url_invalid(inputs)
	if (locale === "cs") return __cs.db_url_invalid(inputs)
	return __en.db_url_invalid(inputs)
});
/**
* | output |
* | --- |
* | "the database URL has a malformed password" |
*
* @param {Db_Url_PasswordInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const db_url_password = /** @type {((inputs?: Db_Url_PasswordInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Db_Url_PasswordInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.db_url_password(inputs)
	if (locale === "cs") return __cs.db_url_password(inputs)
	return __en.db_url_password(inputs)
});
/**
* | output |
* | --- |
* | "{id}, deleted after {date}" |
*
* @param {Deletions_AfterInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_after = /** @type {((inputs: Deletions_AfterInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_AfterInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_after(inputs)
	if (locale === "cs") return __cs.deletions_after(inputs)
	return __en.deletions_after(inputs)
});
/**
* | output |
* | --- |
* | "Open, but the deletion log says otherwise:" |
*
* @param {Deletions_BackInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_back = /** @type {((inputs?: Deletions_BackInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_BackInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_back(inputs)
	if (locale === "cs") return __cs.deletions_back(inputs)
	return __en.deletions_back(inputs)
});
/**
* | output |
* | --- |
* | "{id}, deleted on {date}" |
*
* @param {Deletions_Back_DeletedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_back_deleted = /** @type {((inputs: Deletions_Back_DeletedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_Back_DeletedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_back_deleted(inputs)
	if (locale === "cs") return __cs.deletions_back_deleted(inputs)
	return __en.deletions_back_deleted(inputs)
});
/**
* | output |
* | --- |
* | "{id}, deletion requested on {date}" |
*
* @param {Deletions_Back_RequestedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_back_requested = /** @type {((inputs: Deletions_Back_RequestedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_Back_RequestedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_back_requested(inputs)
	if (locale === "cs") return __cs.deletions_back_requested(inputs)
	return __en.deletions_back_requested(inputs)
});
/**
* | output |
* | --- |
* | "{id} ({provider}) in {workspaceId}, deleted on {date}" |
*
* @param {Deletions_ChannelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_channel = /** @type {((inputs: Deletions_ChannelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_ChannelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_channel(inputs)
	if (locale === "cs") return __cs.deletions_channel(inputs)
	return __en.deletions_channel(inputs)
});
/**
* | output |
* | --- |
* | "so long ago that the database may have forgotten it: check whether it was connected again since" |
*
* @param {Deletions_Channel_OldInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_channel_old = /** @type {((inputs?: Deletions_Channel_OldInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_Channel_OldInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_channel_old(inputs)
	if (locale === "cs") return __cs.deletions_channel_old(inputs)
	return __en.deletions_channel_old(inputs)
});
/**
* | output |
* | --- |
* | "connected again since: the command also removes the new connection; old data from the backup may still be there" |
*
* @param {Deletions_Channel_ReconnectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_channel_reconnected = /** @type {((inputs?: Deletions_Channel_ReconnectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_Channel_ReconnectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_channel_reconnected(inputs)
	if (locale === "cs") return __cs.deletions_channel_reconnected(inputs)
	return __en.deletions_channel_reconnected(inputs)
});
/**
* | output |
* | --- |
* | "connected again since: the command also removes the new connection; deleted so long ago that the database may have forgotten it, so perhaps nothing old is left" |
*
* @param {Deletions_Channel_Reconnected_OldInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_channel_reconnected_old = /** @type {((inputs?: Deletions_Channel_Reconnected_OldInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_Channel_Reconnected_OldInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_channel_reconnected_old(inputs)
	if (locale === "cs") return __cs.deletions_channel_reconnected_old(inputs)
	return __en.deletions_channel_reconnected_old(inputs)
});
/**
* | output |
* | --- |
* | "Channels that are back, though Meta asked for their data to be deleted:" |
*
* @param {Deletions_ChannelsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_channels = /** @type {((inputs?: Deletions_ChannelsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_ChannelsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_channels(inputs)
	if (locale === "cs") return __cs.deletions_channels(inputs)
	return __en.deletions_channels(inputs)
});
/**
* | output |
* | --- |
* | "Closed, not deleted yet:" |
*
* @param {Deletions_ClosedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_closed = /** @type {((inputs?: Deletions_ClosedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_ClosedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_closed(inputs)
	if (locale === "cs") return __cs.deletions_closed(inputs)
	return __en.deletions_closed(inputs)
});
/**
* | output |
* | --- |
* | "cannot read {path}" |
*
* @param {Deletions_File_UnreadableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_file_unreadable = /** @type {((inputs: Deletions_File_UnreadableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_File_UnreadableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_file_unreadable(inputs)
	if (locale === "cs") return __cs.deletions_file_unreadable(inputs)
	return __en.deletions_file_unreadable(inputs)
});
/**
* | output |
* | --- |
* | "{path}: line {line} cannot be read" |
*
* @param {Deletions_Line_UnreadableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_line_unreadable = /** @type {((inputs: Deletions_Line_UnreadableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_Line_UnreadableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_line_unreadable(inputs)
	if (locale === "cs") return __cs.deletions_line_unreadable(inputs)
	return __en.deletions_line_unreadable(inputs)
});
/**
* | output |
* | --- |
* | "The deletion log on this server does not go back to the first deletion. Earlier ones may stand only in the copy next to the backups: add --file <backup dir>/..." |
*
* @param {Deletions_Log_IncompleteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_log_incomplete = /** @type {((inputs: Deletions_Log_IncompleteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_Log_IncompleteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_log_incomplete(inputs)
	if (locale === "cs") return __cs.deletions_log_incomplete(inputs)
	return __en.deletions_log_incomplete(inputs)
});
/**
* | output |
* | --- |
* | "expected `deletions list`" |
*
* @param {Deletions_ModeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_mode = /** @type {((inputs?: Deletions_ModeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_ModeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_mode(inputs)
	if (locale === "cs") return __cs.deletions_mode(inputs)
	return __en.deletions_mode(inputs)
});
/**
* | output |
* | --- |
* | "Deleted for good:" |
*
* @param {Deletions_ReceiptsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_receipts = /** @type {((inputs?: Deletions_ReceiptsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_ReceiptsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_receipts(inputs)
	if (locale === "cs") return __cs.deletions_receipts(inputs)
	return __en.deletions_receipts(inputs)
});
/**
* | output |
* | --- |
* | "To repeat them after a restore, run these in this order. Each one says what it would do until you add --yes:" |
*
* @param {Deletions_RepeatInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_repeat = /** @type {((inputs?: Deletions_RepeatInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_RepeatInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_repeat(inputs)
	if (locale === "cs") return __cs.deletions_repeat(inputs)
	return __en.deletions_repeat(inputs)
});
/**
* | output |
* | --- |
* | "{address} in {id}, erased on {date}" |
*
* @param {Deletions_ReviewerInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_reviewer = /** @type {((inputs: Deletions_ReviewerInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_ReviewerInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_reviewer(inputs)
	if (locale === "cs") return __cs.deletions_reviewer(inputs)
	return __en.deletions_reviewer(inputs)
});
/**
* | output |
* | --- |
* | "the workspace is closed, so only if it is opened again" |
*
* @param {Deletions_Reviewer_ClosedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_reviewer_closed = /** @type {((inputs?: Deletions_Reviewer_ClosedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_Reviewer_ClosedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_reviewer_closed(inputs)
	if (locale === "cs") return __cs.deletions_reviewer_closed(inputs)
	return __en.deletions_reviewer_closed(inputs)
});
/**
* | output |
* | --- |
* | "Erased reviewers who are back. An owner or admin of the workspace erases them again under Settings → Review links:" |
*
* @param {Deletions_ReviewersInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_reviewers = /** @type {((inputs?: Deletions_ReviewersInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_ReviewersInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_reviewers(inputs)
	if (locale === "cs") return __cs.deletions_reviewers(inputs)
	return __en.deletions_reviewers(inputs)
});
/**
* | output |
* | --- |
* | "--since must be a date like 2026-12-31" |
*
* @param {Deletions_Since_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_since_invalid = /** @type {((inputs?: Deletions_Since_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_Since_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_since_invalid(inputs)
	if (locale === "cs") return __cs.deletions_since_invalid(inputs)
	return __en.deletions_since_invalid(inputs)
});
/**
* | output |
* | --- |
* | "unconfirmed, check first" |
*
* @param {Deletions_UnconfirmedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_unconfirmed = /** @type {((inputs?: Deletions_UnconfirmedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_UnconfirmedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_unconfirmed(inputs)
	if (locale === "cs") return __cs.deletions_unconfirmed(inputs)
	return __en.deletions_unconfirmed(inputs)
});
/**
* | output |
* | --- |
* | "undone in the log" |
*
* @param {Deletions_UndoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const deletions_undone = /** @type {((inputs?: Deletions_UndoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Deletions_UndoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.deletions_undone(inputs)
	if (locale === "cs") return __cs.deletions_undone(inputs)
	return __en.deletions_undone(inputs)
});
/**
* | output |
* | --- |
* | "--email must be an email address" |
*
* @param {Email_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const email_invalid = /** @type {((inputs?: Email_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Email_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.email_invalid(inputs)
	if (locale === "cs") return __cs.email_invalid(inputs)
	return __en.email_invalid(inputs)
});
/**
* | output |
* | --- |
* | "expected one archive file" |
*
* @param {Expected_One_ArchiveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const expected_one_archive = /** @type {((inputs?: Expected_One_ArchiveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Expected_One_ArchiveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.expected_one_archive(inputs)
	if (locale === "cs") return __cs.expected_one_archive(inputs)
	return __en.expected_one_archive(inputs)
});
/**
* | output |
* | --- |
* | "expected one email" |
*
* @param {Expected_One_EmailInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const expected_one_email = /** @type {((inputs?: Expected_One_EmailInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Expected_One_EmailInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.expected_one_email(inputs)
	if (locale === "cs") return __cs.expected_one_email(inputs)
	return __en.expected_one_email(inputs)
});
/**
* | output |
* | --- |
* | "expected one provider" |
*
* @param {Expected_One_ProviderInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const expected_one_provider = /** @type {((inputs?: Expected_One_ProviderInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Expected_One_ProviderInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.expected_one_provider(inputs)
	if (locale === "cs") return __cs.expected_one_provider(inputs)
	return __en.expected_one_provider(inputs)
});
/**
* | output |
* | --- |
* | "expected a provider and a review state" |
*
* @param {Expected_Review_ArgsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const expected_review_args = /** @type {((inputs?: Expected_Review_ArgsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Expected_Review_ArgsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.expected_review_args(inputs)
	if (locale === "cs") return __cs.expected_review_args(inputs)
	return __en.expected_review_args(inputs)
});
/**
* | output |
* | --- |
* | "the second factor is cleared and every session of this person has ended; their password alone now opens the account" |
*
* @param {Factor_ClearedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_cleared = /** @type {((inputs?: Factor_ClearedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_ClearedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_cleared(inputs)
	if (locale === "cs") return __cs.factor_cleared(inputs)
	return __en.factor_cleared(inputs)
});
/**
* | output |
* | --- |
* | "someone has been guessing this person's codes, so they know the password; nothing was changed. Run `kronaut user reset-password <email>`, wait until the pers..." |
*
* @param {Factor_GuessedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_guessed = /** @type {((inputs?: Factor_GuessedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_GuessedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_guessed(inputs)
	if (locale === "cs") return __cs.factor_guessed(inputs)
	return __en.factor_guessed(inputs)
});
/**
* | output |
* | --- |
* | "no setup link could be made; run `kronaut user second-factor-link <email>`" |
*
* @param {Factor_Link_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_link_failed = /** @type {((inputs?: Factor_Link_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Link_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_link_failed(inputs)
	if (locale === "cs") return __cs.factor_link_failed(inputs)
	return __en.factor_link_failed(inputs)
});
/**
* | output |
* | --- |
* | "they can set up a new one with this link, once, within 15 minutes; they need their password" |
*
* @param {Factor_Link_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_link_hint = /** @type {((inputs?: Factor_Link_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Link_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_link_hint(inputs)
	if (locale === "cs") return __cs.factor_link_hint(inputs)
	return __en.factor_link_hint(inputs)
});
/**
* | output |
* | --- |
* | "no email could be queued; tell this person yourself that their second factor was cleared" |
*
* @param {Factor_Mail_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_mail_failed = /** @type {((inputs?: Factor_Mail_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Mail_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_mail_failed(inputs)
	if (locale === "cs") return __cs.factor_mail_failed(inputs)
	return __en.factor_mail_failed(inputs)
});
/**
* | output |
* | --- |
* | "if this server can send email, they also get a link of their own by email, valid for 3 days; if not, or if their address is in KRONAUT_INSTANCE_ADMINS, send ..." |
*
* @param {First_Password_MailInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const first_password_mail = /** @type {((inputs?: First_Password_MailInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<First_Password_MailInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.first_password_mail(inputs)
	if (locale === "cs") return __cs.first_password_mail(inputs)
	return __en.first_password_mail(inputs)
});
/**
* | output |
* | --- |
* | "the identity file holds no age identity" |
*
* @param {Identity_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const identity_empty = /** @type {((inputs?: Identity_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Identity_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.identity_empty(inputs)
	if (locale === "cs") return __cs.identity_empty(inputs)
	return __en.identity_empty(inputs)
});
/**
* | output |
* | --- |
* | "the identity file holds an invalid age identity" |
*
* @param {Identity_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const identity_invalid = /** @type {((inputs?: Identity_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Identity_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.identity_invalid(inputs)
	if (locale === "cs") return __cs.identity_invalid(inputs)
	return __en.identity_invalid(inputs)
});
/**
* | output |
* | --- |
* | "cannot read the identity file" |
*
* @param {Identity_UnreadableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const identity_unreadable = /** @type {((inputs?: Identity_UnreadableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Identity_UnreadableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.identity_unreadable(inputs)
	if (locale === "cs") return __cs.identity_unreadable(inputs)
	return __en.identity_unreadable(inputs)
});
/**
* | output |
* | --- |
* | "restore epoch {epoch}; publishing is paused in restore quarantine" |
*
* @param {Import_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const import_done = /** @type {((inputs: Import_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Import_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.import_done(inputs)
	if (locale === "cs") return __cs.import_done(inputs)
	return __en.import_done(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} media file was missing or damaged in the backup and is not restored; the log above names it" |
* | * | "{count} media files were missing or damaged in the backup and are not restored; the log above names them" |
*
* @param {Import_Media_SkippedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const import_media_skipped = /** @type {((inputs: Import_Media_SkippedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Import_Media_SkippedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.import_media_skipped(inputs)
	if (locale === "cs") return __cs.import_media_skipped(inputs)
	return __en.import_media_skipped(inputs)
});
/**
* | output |
* | --- |
* | "run `kronaut migrate`, have owners and admins confirm API keys, agents, standing approvals and webhooks in the app, review the quarantined posts, then run `k..." |
*
* @param {Import_NextInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const import_next = /** @type {((inputs?: Import_NextInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Import_NextInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.import_next(inputs)
	if (locale === "cs") return __cs.import_next(inputs)
	return __en.import_next(inputs)
});
/**
* | output |
* | --- |
* | "an active key cannot be deleted; activate a next key first" |
*
* @param {Key_ActiveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const key_active = /** @type {((inputs?: Key_ActiveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Key_ActiveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.key_active(inputs)
	if (locale === "cs") return __cs.key_active(inputs)
	return __en.key_active(inputs)
});
/**
* | output |
* | --- |
* | "key {kid} still signs for the credentials of channels; they must reconnect, or stay disconnected for 30 days, before it can be deleted" |
*
* @param {Key_In_UseInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const key_in_use = /** @type {((inputs: Key_In_UseInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Key_In_UseInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.key_in_use(inputs)
	if (locale === "cs") return __cs.key_in_use(inputs)
	return __en.key_in_use(inputs)
});
/**
* | output |
* | --- |
* | "no key with this kid for this app" |
*
* @param {Key_Not_FoundInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const key_not_found = /** @type {((inputs?: Key_Not_FoundInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Key_Not_FoundInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.key_not_found(inputs)
	if (locale === "cs") return __cs.key_not_found(inputs)
	return __en.key_not_found(inputs)
});
/**
* | output |
* | --- |
* | "only a next key can be activated; this one is {status}" |
*
* @param {Key_Not_NextInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const key_not_next = /** @type {((inputs: Key_Not_NextInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Key_Not_NextInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.key_not_next(inputs)
	if (locale === "cs") return __cs.key_not_next(inputs)
	return __en.key_not_next(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "key {kid} was retired less than {count} minute ago; connects started before the rotation may still need it" |
* | * | "key {kid} was retired less than {count} minutes ago; connects started before the rotation may still need it" |
*
* @param {Key_Recently_RetiredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const key_recently_retired = /** @type {((inputs: Key_Recently_RetiredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Key_Recently_RetiredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.key_recently_retired(inputs)
	if (locale === "cs") return __cs.key_recently_retired(inputs)
	return __en.key_recently_retired(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "the keyring lacks KEK version {versions}; set KRONAUT_KEK_<n> before importing" |
* | * | "the keyring lacks KEK versions {versions}; set KRONAUT_KEK_<n> for each before importing" |
*
* @param {Keyring_MissingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const keyring_missing = /** @type {((inputs: Keyring_MissingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Keyring_MissingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.keyring_missing(inputs)
	if (locale === "cs") return __cs.keyring_missing(inputs)
	return __en.keyring_missing(inputs)
});
/**
* | output |
* | --- |
* | "none" |
*
* @param {List_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const list_none = /** @type {((inputs?: List_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<List_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.list_none(inputs)
	if (locale === "cs") return __cs.list_none(inputs)
	return __en.list_none(inputs)
});
/**
* | output |
* | --- |
* | "{option} must be one of {locales}" |
*
* @param {Locale_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const locale_invalid = /** @type {((inputs: Locale_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Locale_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.locale_invalid(inputs)
	if (locale === "cs") return __cs.locale_invalid(inputs)
	return __en.locale_invalid(inputs)
});
/**
* | output |
* | --- |
* | "manifest.json is not valid JSON" |
*
* @param {Manifest_Invalid_JsonInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const manifest_invalid_json = /** @type {((inputs?: Manifest_Invalid_JsonInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Manifest_Invalid_JsonInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.manifest_invalid_json(inputs)
	if (locale === "cs") return __cs.manifest_invalid_json(inputs)
	return __en.manifest_invalid_json(inputs)
});
/**
* | output |
* | --- |
* | "manifest.json is too large" |
*
* @param {Manifest_Too_LargeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const manifest_too_large = /** @type {((inputs?: Manifest_Too_LargeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Manifest_Too_LargeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.manifest_too_large(inputs)
	if (locale === "cs") return __cs.manifest_too_large(inputs)
	return __en.manifest_too_large(inputs)
});
/**
* | output |
* | --- |
* | "manifest.json is not a format {format} manifest" |
*
* @param {Manifest_Wrong_FormatInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const manifest_wrong_format = /** @type {((inputs: Manifest_Wrong_FormatInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Manifest_Wrong_FormatInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.manifest_wrong_format(inputs)
	if (locale === "cs") return __cs.manifest_wrong_format(inputs)
	return __en.manifest_wrong_format(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} of {total} media files of this backup is missing, damaged or unreadable. The files lie in the folder `media-copies` beside the archive, so copy the w..." |
* | * | "{count} of {total} media files of this backup are missing, damaged or unreadable. The files lie in the folder `media-copies` beside the archive, so copy the ..." |
*
* @param {Media_Copies_DamagedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_copies_damaged = /** @type {((inputs: Media_Copies_DamagedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Copies_DamagedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_copies_damaged(inputs)
	if (locale === "cs") return __cs.media_copies_damaged(inputs)
	return __en.media_copies_damaged(inputs)
});
/**
* | output |
* | --- |
* | "the database is restored and quarantined (restore epoch {epoch}), but copying media failed: {reason}" |
*
* @param {Media_Copy_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_copy_failed = /** @type {((inputs: Media_Copy_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Copy_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_copy_failed(inputs)
	if (locale === "cs") return __cs.media_copy_failed(inputs)
	return __en.media_copy_failed(inputs)
});
/**
* | output |
* | --- |
* | "the archive's list of media files is damaged" |
*
* @param {Media_List_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_list_invalid = /** @type {((inputs?: Media_List_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_List_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_list_invalid(inputs)
	if (locale === "cs") return __cs.media_list_invalid(inputs)
	return __en.media_list_invalid(inputs)
});
/**
* | output |
* | --- |
* | "the instance has never started; start the server once, then export" |
*
* @param {Never_StartedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const never_started = /** @type {((inputs?: Never_StartedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Never_StartedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.never_started(inputs)
	if (locale === "cs") return __cs.never_started(inputs)
	return __en.never_started(inputs)
});
/**
* | output |
* | --- |
* | "the database has no migrations" |
*
* @param {No_MigrationsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const no_migrations = /** @type {((inputs?: No_MigrationsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<No_MigrationsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.no_migrations(inputs)
	if (locale === "cs") return __cs.no_migrations(inputs)
	return __en.no_migrations(inputs)
});
/**
* | output |
* | --- |
* | "the database holds no Kronaut schema" |
*
* @param {No_SchemaInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const no_schema = /** @type {((inputs?: No_SchemaInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<No_SchemaInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.no_schema(inputs)
	if (locale === "cs") return __cs.no_schema(inputs)
	return __en.no_schema(inputs)
});
/**
* | output |
* | --- |
* | "{option} must not be empty" |
*
* @param {Option_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const option_empty = /** @type {((inputs: Option_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Option_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.option_empty(inputs)
	if (locale === "cs") return __cs.option_empty(inputs)
	return __en.option_empty(inputs)
});
/**
* | output |
* | --- |
* | "{option} is required" |
*
* @param {Option_RequiredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const option_required = /** @type {((inputs: Option_RequiredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Option_RequiredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.option_required(inputs)
	if (locale === "cs") return __cs.option_required(inputs)
	return __en.option_required(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{option} must be at most {count} character" |
* | * | "{option} must be at most {count} characters" |
*
* @param {Option_Too_LongInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const option_too_long = /** @type {((inputs: Option_Too_LongInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Option_Too_LongInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.option_too_long(inputs)
	if (locale === "cs") return __cs.option_too_long(inputs)
	return __en.option_too_long(inputs)
});
/**
* | output |
* | --- |
* | "the output file already exists" |
*
* @param {Output_ExistsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const output_exists = /** @type {((inputs?: Output_ExistsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Output_ExistsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.output_exists(inputs)
	if (locale === "cs") return __cs.output_exists(inputs)
	return __en.output_exists(inputs)
});
/**
* | output |
* | --- |
* | "--email, --name and --workspace are required" |
*
* @param {Owner_Options_RequiredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const owner_options_required = /** @type {((inputs?: Owner_Options_RequiredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Owner_Options_RequiredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.owner_options_required(inputs)
	if (locale === "cs") return __cs.owner_options_required(inputs)
	return __en.owner_options_required(inputs)
});
/**
* | output |
* | --- |
* | "a .partial file from an earlier export exists; remove it first" |
*
* @param {Partial_ExistsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const partial_exists = /** @type {((inputs?: Partial_ExistsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Partial_ExistsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.partial_exists(inputs)
	if (locale === "cs") return __cs.partial_exists(inputs)
	return __en.partial_exists(inputs)
});
/**
* | output |
* | --- |
* | "this server has more than one {provider} app: {list}. Name one with --client-id; nothing was changed" |
*
* @param {Provider_App_ChooseInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const provider_app_choose = /** @type {((inputs: Provider_App_ChooseInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_App_ChooseInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.provider_app_choose(inputs)
	if (locale === "cs") return __cs.provider_app_choose(inputs)
	return __en.provider_app_choose(inputs)
});
/**
* | provider | output |
* | --- | --- |
* | "bluesky" | "a {provider} app is already registered: {id}; to register it again, run provider-app remove {provider} --client-id {clientId} first" |
* | "instagram" | "an {provider} app is already registered: {id}; to change its secret, run provider-app replace-secret {provider} --client-id {clientId}, or run provider-app r..." |
* | "x_com" | "an {provider} app is already registered: {id}; to change its secret, run provider-app replace-secret {provider} --client-id {clientId}, or run provider-app r..." |
* | * | "a {provider} app is already registered: {id}; to change its secret, run provider-app replace-secret {provider} --client-id {clientId}, or run provider-app re..." |
*
* @param {Provider_App_ExistsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const provider_app_exists = /** @type {((inputs: Provider_App_ExistsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_App_ExistsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.provider_app_exists(inputs)
	if (locale === "cs") return __cs.provider_app_exists(inputs)
	return __en.provider_app_exists(inputs)
});
/**
* | output |
* | --- |
* | "a channel belongs to the {provider} app {clientId}, so it can't be removed; nothing was changed" |
*
* @param {Provider_App_In_UseInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const provider_app_in_use = /** @type {((inputs: Provider_App_In_UseInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_App_In_UseInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.provider_app_in_use(inputs)
	if (locale === "cs") return __cs.provider_app_in_use(inputs)
	return __en.provider_app_in_use(inputs)
});
/**
* | output |
* | --- |
* | "no active {provider} app is registered on this server" |
*
* @param {Provider_App_MissingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const provider_app_missing = /** @type {((inputs: Provider_App_MissingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_App_MissingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.provider_app_missing(inputs)
	if (locale === "cs") return __cs.provider_app_missing(inputs)
	return __en.provider_app_missing(inputs)
});
/**
* | output |
* | --- |
* | "no such {provider} app is registered on this server" |
*
* @param {Provider_App_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const provider_app_none = /** @type {((inputs: Provider_App_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_App_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.provider_app_none(inputs)
	if (locale === "cs") return __cs.provider_app_none(inputs)
	return __en.provider_app_none(inputs)
});
/**
* | output |
* | --- |
* | "no provider app has this id" |
*
* @param {Provider_App_Not_FoundInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const provider_app_not_found = /** @type {((inputs?: Provider_App_Not_FoundInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_App_Not_FoundInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.provider_app_not_found(inputs)
	if (locale === "cs") return __cs.provider_app_not_found(inputs)
	return __en.provider_app_not_found(inputs)
});
/**
* | output |
* | --- |
* | "the {provider} app {clientId} is turned off; to register it again, run provider-app remove {provider} --client-id {clientId} first" |
*
* @param {Provider_App_OffInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const provider_app_off = /** @type {((inputs: Provider_App_OffInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_App_OffInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.provider_app_off(inputs)
	if (locale === "cs") return __cs.provider_app_off(inputs)
	return __en.provider_app_off(inputs)
});
/**
* | output |
* | --- |
* | "the {provider} app {clientId} is active, and with a second active app nobody could connect; nothing was changed. If {clientId} is the wrong app, remove it fi..." |
*
* @param {Provider_App_SecondInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const provider_app_second = /** @type {((inputs: Provider_App_SecondInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_App_SecondInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.provider_app_second(inputs)
	if (locale === "cs") return __cs.provider_app_second(inputs)
	return __en.provider_app_second(inputs)
});
/**
* | output |
* | --- |
* | "only bluesky, discord, discord_bot, facebook, instagram, linkedin, pinterest, threads, tiktok, x_com or youtube can be registered" |
*
* @param {Provider_UnsupportedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const provider_unsupported = /** @type {((inputs?: Provider_UnsupportedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_UnsupportedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.provider_unsupported(inputs)
	if (locale === "cs") return __cs.provider_unsupported(inputs)
	return __en.provider_unsupported(inputs)
});
/**
* | output |
* | --- |
* | "a {provider} app has no secret to replace" |
*
* @param {Provider_Without_SecretInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const provider_without_secret = /** @type {((inputs: Provider_Without_SecretInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_Without_SecretInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.provider_without_secret(inputs)
	if (locale === "cs") return __cs.provider_without_secret(inputs)
	return __en.provider_without_secret(inputs)
});
/**
* | output |
* | --- |
* | "have owners and admins confirm, review the held posts, then run `kronaut release` again" |
*
* @param {Release_AgainInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const release_again = /** @type {((inputs?: Release_AgainInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Release_AgainInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.release_again(inputs)
	if (locale === "cs") return __cs.release_again(inputs)
	return __en.release_again(inputs)
});
/**
* | output |
* | --- |
* | "this database belonged to another installation, so it now counts as restored and nothing was released yet" |
*
* @param {Release_Marked_CopyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const release_marked_copy = /** @type {((inputs?: Release_Marked_CopyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Release_Marked_CopyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.release_marked_copy(inputs)
	if (locale === "cs") return __cs.release_marked_copy(inputs)
	return __en.release_marked_copy(inputs)
});
/**
* | output |
* | --- |
* | "the database is older than this version, so nothing was released. Run `kronaut migrate` first" |
*
* @param {Release_Needs_MigrateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const release_needs_migrate = /** @type {((inputs?: Release_Needs_MigrateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Release_Needs_MigrateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.release_needs_migrate(inputs)
	if (locale === "cs") return __cs.release_needs_migrate(inputs)
	return __en.release_needs_migrate(inputs)
});
/**
* | output |
* | --- |
* | "every session and every review link has ended, and API keys, agents, standing approvals and webhooks are paused until an owner or admin confirms each one in ..." |
*
* @param {Restore_Check_PeopleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const restore_check_people = /** @type {((inputs?: Restore_Check_PeopleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Restore_Check_PeopleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.restore_check_people(inputs)
	if (locale === "cs") return __cs.restore_check_people(inputs)
	return __en.restore_check_people(inputs)
});
/**
* | output |
* | --- |
* | "what was deleted after the backup is back. Run `kronaut deletions list` after `kronaut migrate` and before `kronaut release`, and add --file <backup dir>/{fi..." |
*
* @param {Restore_DeletionsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const restore_deletions = /** @type {((inputs: Restore_DeletionsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Restore_DeletionsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.restore_deletions(inputs)
	if (locale === "cs") return __cs.restore_deletions(inputs)
	return __en.restore_deletions(inputs)
});
/**
* | output |
* | --- |
* | "publishing is paused, but the restored database is older than this version, so old sessions, review links, API keys, agents or webhooks may still work. Run `..." |
*
* @param {Restore_Needs_MigrateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const restore_needs_migrate = /** @type {((inputs?: Restore_Needs_MigrateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Restore_Needs_MigrateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.restore_needs_migrate(inputs)
	if (locale === "cs") return __cs.restore_needs_migrate(inputs)
	return __en.restore_needs_migrate(inputs)
});
/**
* | output |
* | --- |
* | "the restored database has no instance state" |
*
* @param {Restored_No_StateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const restored_no_state = /** @type {((inputs?: Restored_No_StateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Restored_No_StateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.restored_no_state(inputs)
	if (locale === "cs") return __cs.restored_no_state(inputs)
	return __en.restored_no_state(inputs)
});
/**
* | output |
* | --- |
* | "the database is restored and quarantined, but it could not be read, so the media files are missing: {reason}" |
*
* @param {Restored_UnreadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const restored_unread = /** @type {((inputs: Restored_UnreadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Restored_UnreadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.restored_unread(inputs)
	if (locale === "cs") return __cs.restored_unread(inputs)
	return __en.restored_unread(inputs)
});
/**
* | output |
* | --- |
* | "the review state must be unknown, development, in_review, approved or limited" |
*
* @param {Review_State_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const review_state_invalid = /** @type {((inputs?: Review_State_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Review_State_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.review_state_invalid(inputs)
	if (locale === "cs") return __cs.review_state_invalid(inputs)
	return __en.review_state_invalid(inputs)
});
/**
* | output |
* | --- |
* | "the app secret on stdin is empty" |
*
* @param {Secret_Stdin_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const secret_stdin_empty = /** @type {((inputs?: Secret_Stdin_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Secret_Stdin_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.secret_stdin_empty(inputs)
	if (locale === "cs") return __cs.secret_stdin_empty(inputs)
	return __en.secret_stdin_empty(inputs)
});
/**
* | output |
* | --- |
* | "the app secret on stdin must be one line" |
*
* @param {Secret_Stdin_LinesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const secret_stdin_lines = /** @type {((inputs?: Secret_Stdin_LinesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Secret_Stdin_LinesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.secret_stdin_lines(inputs)
	if (locale === "cs") return __cs.secret_stdin_lines(inputs)
	return __en.secret_stdin_lines(inputs)
});
/**
* | output |
* | --- |
* | "pipe the app secret on stdin" |
*
* @param {Secret_Stdin_TtyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const secret_stdin_tty = /** @type {((inputs?: Secret_Stdin_TtyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Secret_Stdin_TtyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.secret_stdin_tty(inputs)
	if (locale === "cs") return __cs.secret_stdin_tty(inputs)
	return __en.secret_stdin_tty(inputs)
});
/**
* | output |
* | --- |
* | "this account has a second factor already; clear it first if the person lost it" |
*
* @param {Setup_Link_Has_FactorInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const setup_link_has_factor = /** @type {((inputs?: Setup_Link_Has_FactorInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Setup_Link_Has_FactorInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.setup_link_has_factor(inputs)
	if (locale === "cs") return __cs.setup_link_has_factor(inputs)
	return __en.setup_link_has_factor(inputs)
});
/**
* | output |
* | --- |
* | "this account has no password yet; run `kronaut user reset-password <email>` instead" |
*
* @param {Setup_Link_No_PasswordInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const setup_link_no_password = /** @type {((inputs?: Setup_Link_No_PasswordInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Setup_Link_No_PasswordInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.setup_link_no_password(inputs)
	if (locale === "cs") return __cs.setup_link_no_password(inputs)
	return __en.setup_link_no_password(inputs)
});
/**
* | output |
* | --- |
* | "--slug must match {pattern}" |
*
* @param {Slug_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const slug_invalid = /** @type {((inputs: Slug_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Slug_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.slug_invalid(inputs)
	if (locale === "cs") return __cs.slug_invalid(inputs)
	return __en.slug_invalid(inputs)
});
/**
* | output |
* | --- |
* | "cannot derive a slug from the workspace name; pass --slug" |
*
* @param {Slug_UnderivableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const slug_underivable = /** @type {((inputs?: Slug_UnderivableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Slug_UnderivableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.slug_underivable(inputs)
	if (locale === "cs") return __cs.slug_underivable(inputs)
	return __en.slug_underivable(inputs)
});
/**
* | output |
* | --- |
* | "the target database is not empty" |
*
* @param {Target_Db_Not_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const target_db_not_empty = /** @type {((inputs?: Target_Db_Not_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Target_Db_Not_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.target_db_not_empty(inputs)
	if (locale === "cs") return __cs.target_db_not_empty(inputs)
	return __en.target_db_not_empty(inputs)
});
/**
* | output |
* | --- |
* | "the target media directory is not empty" |
*
* @param {Target_Media_Not_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const target_media_not_empty = /** @type {((inputs?: Target_Media_Not_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Target_Media_Not_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.target_media_not_empty(inputs)
	if (locale === "cs") return __cs.target_media_not_empty(inputs)
	return __en.target_media_not_empty(inputs)
});
/**
* | output |
* | --- |
* | "{option} must be an IANA time zone" |
*
* @param {Timezone_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const timezone_invalid = /** @type {((inputs: Timezone_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Timezone_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.timezone_invalid(inputs)
	if (locale === "cs") return __cs.timezone_invalid(inputs)
	return __en.timezone_invalid(inputs)
});
/**
* | output |
* | --- |
* | "{tool} failed" |
*
* @param {Tool_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const tool_failed = /** @type {((inputs: Tool_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Tool_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.tool_failed(inputs)
	if (locale === "cs") return __cs.tool_failed(inputs)
	return __en.tool_failed(inputs)
});
/**
* | output |
* | --- |
* | "{tool} was not found on PATH" |
*
* @param {Tool_MissingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const tool_missing = /** @type {((inputs: Tool_MissingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Tool_MissingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.tool_missing(inputs)
	if (locale === "cs") return __cs.tool_missing(inputs)
	return __en.tool_missing(inputs)
});
/**
* | output |
* | --- |
* | "{tool} stopped reading" |
*
* @param {Tool_Stopped_ReadingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const tool_stopped_reading = /** @type {((inputs: Tool_Stopped_ReadingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Tool_Stopped_ReadingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.tool_stopped_reading(inputs)
	if (locale === "cs") return __cs.tool_stopped_reading(inputs)
	return __en.tool_stopped_reading(inputs)
});
/**
* | output |
* | --- |
* | "{tool} must be PostgreSQL {major}, found {found}" |
*
* @param {Tool_VersionInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const tool_version = /** @type {((inputs: Tool_VersionInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Tool_VersionInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.tool_version(inputs)
	if (locale === "cs") return __cs.tool_version(inputs)
	return __en.tool_version(inputs)
});
/**
* | output |
* | --- |
* | "{tool} must be PostgreSQL {major}, found an unknown version" |
*
* @param {Tool_Version_UnknownInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const tool_version_unknown = /** @type {((inputs: Tool_Version_UnknownInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Tool_Version_UnknownInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.tool_version_unknown(inputs)
	if (locale === "cs") return __cs.tool_version_unknown(inputs)
	return __en.tool_version_unknown(inputs)
});
/**
* | output |
* | --- |
* | "an unexpected error" |
*
* @param {Unexpected_ErrorInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const unexpected_error = /** @type {((inputs?: Unexpected_ErrorInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Unexpected_ErrorInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.unexpected_error(inputs)
	if (locale === "cs") return __cs.unexpected_error(inputs)
	return __en.unexpected_error(inputs)
});
/**
* | output |
* | --- |
* | "unknown command" |
*
* @param {Unknown_CommandInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const unknown_command = /** @type {((inputs?: Unknown_CommandInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Unknown_CommandInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.unknown_command(inputs)
	if (locale === "cs") return __cs.unknown_command(inputs)
	return __en.unknown_command(inputs)
});
/**
* | output |
* | --- |
* | "unknown provider-app key command" |
*
* @param {Unknown_Key_CommandInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const unknown_key_command = /** @type {((inputs?: Unknown_Key_CommandInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Unknown_Key_CommandInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.unknown_key_command(inputs)
	if (locale === "cs") return __cs.unknown_key_command(inputs)
	return __en.unknown_key_command(inputs)
});
/**
* | output |
* | --- |
* | "unknown provider-app command" |
*
* @param {Unknown_Provider_App_CommandInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const unknown_provider_app_command = /** @type {((inputs?: Unknown_Provider_App_CommandInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Unknown_Provider_App_CommandInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.unknown_provider_app_command(inputs)
	if (locale === "cs") return __cs.unknown_provider_app_command(inputs)
	return __en.unknown_provider_app_command(inputs)
});
/**
* | output |
* | --- |
* | "unknown user command" |
*
* @param {Unknown_User_CommandInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const unknown_user_command = /** @type {((inputs?: Unknown_User_CommandInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Unknown_User_CommandInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.unknown_user_command(inputs)
	if (locale === "cs") return __cs.unknown_user_command(inputs)
	return __en.unknown_user_command(inputs)
});
/**
* | output |
* | --- |
* | "app secret on stdin" |
*
* @param {Usage_App_Secret_StdinInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const usage_app_secret_stdin = /** @type {((inputs?: Usage_App_Secret_StdinInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Usage_App_Secret_StdinInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.usage_app_secret_stdin(inputs)
	if (locale === "cs") return __cs.usage_app_secret_stdin(inputs)
	return __en.usage_app_secret_stdin(inputs)
});
/**
* | output |
* | --- |
* | "client secret, then bot token, one per line on stdin" |
*
* @param {Usage_Bot_Token_StdinInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const usage_bot_token_stdin = /** @type {((inputs?: Usage_Bot_Token_StdinInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Usage_Bot_Token_StdinInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.usage_bot_token_stdin(inputs)
	if (locale === "cs") return __cs.usage_bot_token_stdin(inputs)
	return __en.usage_bot_token_stdin(inputs)
});
/**
* | output |
* | --- |
* | "client secret on stdin" |
*
* @param {Usage_Client_Secret_StdinInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const usage_client_secret_stdin = /** @type {((inputs?: Usage_Client_Secret_StdinInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Usage_Client_Secret_StdinInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.usage_client_secret_stdin(inputs)
	if (locale === "cs") return __cs.usage_client_secret_stdin(inputs)
	return __en.usage_client_secret_stdin(inputs)
});
/**
* | output |
* | --- |
* | "the same secrets on stdin as for register" |
*
* @param {Usage_Replace_Secret_StdinInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const usage_replace_secret_stdin = /** @type {((inputs?: Usage_Replace_Secret_StdinInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Usage_Replace_Secret_StdinInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.usage_replace_secret_stdin(inputs)
	if (locale === "cs") return __cs.usage_replace_secret_stdin(inputs)
	return __en.usage_replace_secret_stdin(inputs)
});
/**
* | output |
* | --- |
* | "usage:" |
*
* @param {Usage_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const usage_title = /** @type {((inputs?: Usage_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Usage_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.usage_title(inputs)
	if (locale === "cs") return __cs.usage_title(inputs)
	return __en.usage_title(inputs)
});
/**
* | output |
* | --- |
* | "a user with this email already exists" |
*
* @param {User_Email_TakenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const user_email_taken = /** @type {((inputs?: User_Email_TakenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<User_Email_TakenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.user_email_taken(inputs)
	if (locale === "cs") return __cs.user_email_taken(inputs)
	return __en.user_email_taken(inputs)
});
/**
* | output |
* | --- |
* | "no active user has this email" |
*
* @param {User_Not_FoundInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const user_not_found = /** @type {((inputs?: User_Not_FoundInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<User_Not_FoundInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.user_not_found(inputs)
	if (locale === "cs") return __cs.user_not_found(inputs)
	return __en.user_not_found(inputs)
});
/**
* | output |
* | --- |
* | "the workspace \"{name}\" is closed and will be deleted for good after {date}. Until then: kronaut workspace undo-deletion {id} --yes" |
*
* @param {Workspace_Delete_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_delete_done = /** @type {((inputs: Workspace_Delete_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Delete_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_delete_done(inputs)
	if (locale === "cs") return __cs.workspace_delete_done(inputs)
	return __en.workspace_delete_done(inputs)
});
/**
* | output |
* | --- |
* | "this would close the workspace \"{name}\" ({id}) now and delete it for good after {date}. Add --yes to do it." |
*
* @param {Workspace_Delete_PlanInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_delete_plan = /** @type {((inputs: Workspace_Delete_PlanInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Delete_PlanInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_delete_plan(inputs)
	if (locale === "cs") return __cs.workspace_delete_plan(inputs)
	return __en.workspace_delete_plan(inputs)
});
/**
* | output |
* | --- |
* | "an export of this workspace is still being made; try again when it is done" |
*
* @param {Workspace_Export_RunningInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_export_running = /** @type {((inputs?: Workspace_Export_RunningInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Export_RunningInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_export_running(inputs)
	if (locale === "cs") return __cs.workspace_export_running(inputs)
	return __en.workspace_export_running(inputs)
});
/**
* | output |
* | --- |
* | "the workspace id must be a UUID or start with {prefix}" |
*
* @param {Workspace_Id_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_id_invalid = /** @type {((inputs: Workspace_Id_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Id_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_id_invalid(inputs)
	if (locale === "cs") return __cs.workspace_id_invalid(inputs)
	return __en.workspace_id_invalid(inputs)
});
/**
* | output |
* | --- |
* | "expected `workspace delete` or `workspace undo-deletion`" |
*
* @param {Workspace_ModeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_mode = /** @type {((inputs?: Workspace_ModeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_ModeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_mode(inputs)
	if (locale === "cs") return __cs.workspace_mode(inputs)
	return __en.workspace_mode(inputs)
});
/**
* | output |
* | --- |
* | "this workspace has no owner, so it cannot be opened again" |
*
* @param {Workspace_No_OwnerInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_no_owner = /** @type {((inputs?: Workspace_No_OwnerInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_No_OwnerInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_no_owner(inputs)
	if (locale === "cs") return __cs.workspace_no_owner(inputs)
	return __en.workspace_no_owner(inputs)
});
/**
* | output |
* | --- |
* | "no closed workspace has this id" |
*
* @param {Workspace_Not_ClosedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_not_closed = /** @type {((inputs?: Workspace_Not_ClosedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Not_ClosedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_not_closed(inputs)
	if (locale === "cs") return __cs.workspace_not_closed(inputs)
	return __en.workspace_not_closed(inputs)
});
/**
* | output |
* | --- |
* | "no open workspace has this id" |
*
* @param {Workspace_Not_OpenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_not_open = /** @type {((inputs?: Workspace_Not_OpenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Not_OpenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_not_open(inputs)
	if (locale === "cs") return __cs.workspace_not_open(inputs)
	return __en.workspace_not_open(inputs)
});
/**
* | output |
* | --- |
* | "a workspace with this slug already exists; pass another --slug" |
*
* @param {Workspace_Slug_TakenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_slug_taken = /** @type {((inputs?: Workspace_Slug_TakenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Slug_TakenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_slug_taken(inputs)
	if (locale === "cs") return __cs.workspace_slug_taken(inputs)
	return __en.workspace_slug_taken(inputs)
});
/**
* | output |
* | --- |
* | "the workspace \"{name}\" is open again. Canceled posts: {posts}, of these evergreen: {evergreen}. Feeds stay paused." |
*
* @param {Workspace_Undo_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_undo_done = /** @type {((inputs: Workspace_Undo_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Undo_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_undo_done(inputs)
	if (locale === "cs") return __cs.workspace_undo_done(inputs)
	return __en.workspace_undo_done(inputs)
});
/**
* | output |
* | --- |
* | "this would open the workspace \"{name}\" ({id}) again. Posts that were scheduled stay canceled, and feeds stay paused. Add --yes to do it." |
*
* @param {Workspace_Undo_PlanInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_undo_plan = /** @type {((inputs: Workspace_Undo_PlanInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Undo_PlanInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_undo_plan(inputs)
	if (locale === "cs") return __cs.workspace_undo_plan(inputs)
	return __en.workspace_undo_plan(inputs)
});
/**
* | output |
* | --- |
* | "the 7 days to undo this deletion are over" |
*
* @param {Workspace_Undo_Too_LateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const workspace_undo_too_late = /** @type {((inputs?: Workspace_Undo_Too_LateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Workspace_Undo_Too_LateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.workspace_undo_too_late(inputs)
	if (locale === "cs") return __cs.workspace_undo_too_late(inputs)
	return __en.workspace_undo_too_late(inputs)
});
/**
* | output |
* | --- |
* | "wrong number of arguments" |
*
* @param {Wrong_Argument_CountInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const wrong_argument_count = /** @type {((inputs?: Wrong_Argument_CountInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Wrong_Argument_CountInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.wrong_argument_count(inputs)
	if (locale === "cs") return __cs.wrong_argument_count(inputs)
	return __en.wrong_argument_count(inputs)
});