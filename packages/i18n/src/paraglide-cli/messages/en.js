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
/** @typedef {{}} Client_Id_TakenInputs */
/** @typedef {{}} Config_ErrorInputs */
/** @typedef {{}} Db_Url_InvalidInputs */
/** @typedef {{}} Db_Url_PasswordInputs */
/** @typedef {{ id: NonNullable<unknown>, date: NonNullable<unknown> }} Deletions_AfterInputs */
/** @typedef {{}} Deletions_BackInputs */
/** @typedef {{ id: NonNullable<unknown>, date: NonNullable<unknown> }} Deletions_Back_DeletedInputs */
/** @typedef {{ id: NonNullable<unknown>, date: NonNullable<unknown> }} Deletions_Back_RequestedInputs */
/** @typedef {{}} Deletions_ClosedInputs */
/** @typedef {{ path: NonNullable<unknown> }} Deletions_File_UnreadableInputs */
/** @typedef {{ path: NonNullable<unknown>, line: NonNullable<unknown> }} Deletions_Line_UnreadableInputs */
/** @typedef {{ file: NonNullable<unknown> }} Deletions_Log_IncompleteInputs */
/** @typedef {{}} Deletions_ModeInputs */
/** @typedef {{}} Deletions_NoneInputs */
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
/** @typedef {{ option: NonNullable<unknown>, locales: NonNullable<unknown> }} Locale_InvalidInputs */
/** @typedef {{}} Manifest_Invalid_JsonInputs */
/** @typedef {{}} Manifest_Too_LargeInputs */
/** @typedef {{ format: NonNullable<unknown> }} Manifest_Wrong_FormatInputs */
/** @typedef {{ count: NonNullable<unknown>, total: NonNullable<unknown> }} Media_Copies_DamagedInputs */
/** @typedef {{ epoch: NonNullable<unknown>, reason: NonNullable<unknown> }} Media_Copy_FailedInputs */
/** @typedef {{ version: NonNullable<unknown> }} Media_Key_Forget_DoneInputs */
/** @typedef {{ version: NonNullable<unknown> }} Media_Key_Forget_PlanInputs */
/** @typedef {{ version: NonNullable<unknown> }} Media_Key_Not_In_BackupInputs */
/** @typedef {{ version: NonNullable<unknown> }} Media_Key_Not_LostInputs */
/** @typedef {{}} Media_Key_Server_RunningInputs */
/** @typedef {{ version: NonNullable<unknown> }} Media_Key_UnknownInputs */
/** @typedef {{}} Media_Key_Version_InvalidInputs */
/** @typedef {{ count: NonNullable<unknown>, versions: NonNullable<unknown>, dir: NonNullable<unknown> }} Media_Keys_LackingInputs */
/** @typedef {{}} Media_List_InvalidInputs */
/** @typedef {{}} Media_ModeInputs */
/** @typedef {{ count: NonNullable<unknown>, out: NonNullable<unknown> }} Media_Open_DoneInputs */
/** @typedef {{ count: NonNullable<unknown>, files: NonNullable<unknown> }} Media_Open_FailedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Media_Open_KeptInputs */
/** @typedef {{ from: NonNullable<unknown> }} Media_Open_NoneInputs */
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
import * as __paraglideRegistry from "../registry.js"


export const admin_without_account = /** @type {(inputs: Admin_Without_AccountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`no account: ${i?.email}`)
};

export const archive_changed = /** @type {(inputs: Archive_ChangedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the archive changed while it was being imported`)
};

export const archive_corrupt = /** @type {(inputs: Archive_CorruptInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the archive is corrupt or truncated`)
};

export const archive_dump_first = /** @type {(inputs: Archive_Dump_FirstInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`db.dump must be the first entry`)
};

export const archive_incomplete = /** @type {(inputs: Archive_IncompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`archive is missing db.dump or manifest.json`)
};

export const archive_manifest_last = /** @type {(inputs: Archive_Manifest_LastInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`manifest.json must be the last entry`)
};

export const archive_media_mismatch = /** @type {(inputs: Archive_Media_MismatchInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the media entries do not match the manifest`)
};

export const archive_missing_dump = /** @type {(inputs: Archive_Missing_DumpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`archive is missing db.dump`)
};

export const archive_missing_manifest = /** @type {(inputs: Archive_Missing_ManifestInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`archive is missing manifest.json`)
};

export const archive_non_regular = /** @type {(inputs: Archive_Non_RegularInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`archive holds a non-regular entry`)
};

export const archive_not_file = /** @type {(inputs: Archive_Not_FileInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the archive is not a regular file`)
};

export const archive_outside_whitelist = /** @type {(inputs: Archive_Outside_WhitelistInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`archive holds an entry outside the whitelist`)
};

export const archive_repeats_dump = /** @type {(inputs: Archive_Repeats_DumpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`archive repeats db.dump`)
};

export const archive_repeats_media = /** @type {(inputs: Archive_Repeats_MediaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`archive repeats a media entry`)
};

export const archive_undecryptable = /** @type {(inputs: Archive_UndecryptableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`cannot decrypt the archive: wrong identity or not an age file`)
};

export const archive_unopenable = /** @type {(inputs: Archive_UnopenableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`cannot open the archive file`)
};

export const backup_copies_unsafe = /** @type {(inputs: Backup_Copies_UnsafeInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`the backup ${i?.file} was made, but the copy of ${i?.count} media file may be damaged or missing. The log names the file; check the disk and the free space in the backup directory`);
	return /** @type {LocalizedString} */ (`the backup ${i?.file} was made, but the copies of ${i?.count} media files may be damaged or missing. The log names the files; check the disk and the free space in the backup directory`)
};

export const backup_lock_lost = /** @type {(inputs: Backup_Lock_LostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the connection to the database was lost, so another backup may have started; run it again`)
};

export const backup_mode = /** @type {(inputs: Backup_ModeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`expected \`backup run\` or \`backup schedule\``)
};

export const backup_no_room = /** @type {(inputs: Backup_No_RoomInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`not enough free disk space for this backup: it needs ${i?.needed} with the reserve, and ${i?.free} are free. Nothing was changed; free some space and run it again`)
};

export const backup_running = /** @type {(inputs: Backup_RunningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`another backup or an import is still running; try again when it is done`)
};

export const backup_time_invalid = /** @type {(inputs: Backup_Time_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`KRONAUT_BACKUP_TIME must be HH:MM (24-hour)`)
};

export const bluesky_client_id = /** @type {(inputs: Bluesky_Client_IdInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`bluesky takes no --client-id`)
};

export const bot_token_stdin_lines = /** @type {(inputs: Bot_Token_Stdin_LinesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`pipe the client secret and the bot token on stdin, one per line`)
};

export const client_id_taken = /** @type {(inputs: Client_Id_TakenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`a workspace on this server already uses this client id for its own app`)
};

export const config_error = /** @type {(inputs: Config_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`configuration error`)
};

export const db_url_invalid = /** @type {(inputs: Db_Url_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the database URL is not a valid postgres:// URL`)
};

export const db_url_password = /** @type {(inputs: Db_Url_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the database URL has a malformed password`)
};

export const deletions_after = /** @type {(inputs: Deletions_AfterInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.id}, deleted after ${i?.date}`)
};

export const deletions_back = /** @type {(inputs: Deletions_BackInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Open, but the deletion log says otherwise:`)
};

export const deletions_back_deleted = /** @type {(inputs: Deletions_Back_DeletedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.id}, deleted on ${i?.date}`)
};

export const deletions_back_requested = /** @type {(inputs: Deletions_Back_RequestedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.id}, deletion requested on ${i?.date}`)
};

export const deletions_closed = /** @type {(inputs: Deletions_ClosedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Closed, not deleted yet:`)
};

export const deletions_file_unreadable = /** @type {(inputs: Deletions_File_UnreadableInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`cannot read ${i?.path}`)
};

export const deletions_line_unreadable = /** @type {(inputs: Deletions_Line_UnreadableInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.path}: line ${i?.line} cannot be read`)
};

export const deletions_log_incomplete = /** @type {(inputs: Deletions_Log_IncompleteInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The deletion log on this server does not go back to the first deletion. Earlier ones may stand only in the copy next to the backups: add --file <backup dir>/${i?.file}`)
};

export const deletions_mode = /** @type {(inputs: Deletions_ModeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`expected \`deletions list\``)
};

export const deletions_none = /** @type {(inputs: Deletions_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`none`)
};

export const deletions_receipts = /** @type {(inputs: Deletions_ReceiptsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Deleted for good:`)
};

export const deletions_repeat = /** @type {(inputs: Deletions_RepeatInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`To repeat them after a restore, run these in this order. Each one says what it would do until you add --yes:`)
};

export const deletions_reviewer = /** @type {(inputs: Deletions_ReviewerInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.address} in ${i?.id}, erased on ${i?.date}`)
};

export const deletions_reviewer_closed = /** @type {(inputs: Deletions_Reviewer_ClosedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the workspace is closed, so only if it is opened again`)
};

export const deletions_reviewers = /** @type {(inputs: Deletions_ReviewersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Erased reviewers who are back. An owner or admin of the workspace erases them again under Settings → Review links:`)
};

export const deletions_since_invalid = /** @type {(inputs: Deletions_Since_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`--since must be a date like 2026-12-31`)
};

export const deletions_unconfirmed = /** @type {(inputs: Deletions_UnconfirmedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`unconfirmed, check first`)
};

export const deletions_undone = /** @type {(inputs: Deletions_UndoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`undone in the log`)
};

export const email_invalid = /** @type {(inputs: Email_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`--email must be an email address`)
};

export const expected_one_archive = /** @type {(inputs: Expected_One_ArchiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`expected one archive file`)
};

export const expected_one_email = /** @type {(inputs: Expected_One_EmailInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`expected one email`)
};

export const expected_one_provider = /** @type {(inputs: Expected_One_ProviderInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`expected one provider`)
};

export const expected_review_args = /** @type {(inputs: Expected_Review_ArgsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`expected a provider and a review state`)
};

export const factor_cleared = /** @type {(inputs: Factor_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the second factor is cleared and every session of this person has ended; their password alone now opens the account`)
};

export const factor_guessed = /** @type {(inputs: Factor_GuessedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`someone has been guessing this person's codes, so they know the password; nothing was changed. Run \`kronaut user reset-password <email>\`, wait until the person has set a new password, then run this command again`)
};

export const factor_link_failed = /** @type {(inputs: Factor_Link_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`no setup link could be made; run \`kronaut user second-factor-link <email>\``)
};

export const factor_link_hint = /** @type {(inputs: Factor_Link_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`they can set up a new one with this link, once, within 15 minutes; they need their password`)
};

export const factor_mail_failed = /** @type {(inputs: Factor_Mail_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`no email could be queued; tell this person yourself that their second factor was cleared`)
};

export const first_password_mail = /** @type {(inputs: First_Password_MailInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`if this server can send email, they also get a link of their own by email, valid for 3 days; if not, or if their address is in KRONAUT_INSTANCE_ADMINS, send them this one, it works once, for 15 minutes`)
};

export const identity_empty = /** @type {(inputs: Identity_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the identity file holds no age identity`)
};

export const identity_invalid = /** @type {(inputs: Identity_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the identity file holds an invalid age identity`)
};

export const identity_unreadable = /** @type {(inputs: Identity_UnreadableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`cannot read the identity file`)
};

export const import_done = /** @type {(inputs: Import_DoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`restore epoch ${i?.epoch}; publishing is paused in restore quarantine`)
};

export const import_media_skipped = /** @type {(inputs: Import_Media_SkippedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} media file was missing or damaged in the backup and is not restored; the log above names it`);
	return /** @type {LocalizedString} */ (`${i?.count} media files were missing or damaged in the backup and are not restored; the log above names them`)
};

export const import_next = /** @type {(inputs: Import_NextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`run \`kronaut migrate\`, have owners and admins confirm API keys, agents, standing approvals and webhooks in the app, review the quarantined posts, then run \`kronaut release\``)
};

export const key_active = /** @type {(inputs: Key_ActiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`an active key cannot be deleted; activate a next key first`)
};

export const key_in_use = /** @type {(inputs: Key_In_UseInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`key ${i?.kid} still signs for connected credentials; they must reconnect or be disconnected before it can be deleted`)
};

export const key_not_found = /** @type {(inputs: Key_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`no key with this kid for this app`)
};

export const key_not_next = /** @type {(inputs: Key_Not_NextInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`only a next key can be activated; this one is ${i?.status}`)
};

export const key_recently_retired = /** @type {(inputs: Key_Recently_RetiredInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`key ${i?.kid} was retired less than ${i?.count} minute ago; connects started before the rotation may still need it`);
	return /** @type {LocalizedString} */ (`key ${i?.kid} was retired less than ${i?.count} minutes ago; connects started before the rotation may still need it`)
};

export const keyring_missing = /** @type {(inputs: Keyring_MissingInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`the keyring lacks KEK version ${i?.versions}; set KRONAUT_KEK_<n> before importing`);
	return /** @type {LocalizedString} */ (`the keyring lacks KEK versions ${i?.versions}; set KRONAUT_KEK_<n> for each before importing`)
};

export const locale_invalid = /** @type {(inputs: Locale_InvalidInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.option} must be one of ${i?.locales}`)
};

export const manifest_invalid_json = /** @type {(inputs: Manifest_Invalid_JsonInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`manifest.json is not valid JSON`)
};

export const manifest_too_large = /** @type {(inputs: Manifest_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`manifest.json is too large`)
};

export const manifest_wrong_format = /** @type {(inputs: Manifest_Wrong_FormatInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`manifest.json is not a format ${i?.format} manifest`)
};

export const media_copies_damaged = /** @type {(inputs: Media_Copies_DamagedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} of ${i?.total} media files of this backup is missing, damaged or unreadable. The files lie in the folder \`media-copies\` beside the archive, so copy the whole backup directory. To restore without that file, add --skip-damaged-media`);
	return /** @type {LocalizedString} */ (`${i?.count} of ${i?.total} media files of this backup are missing, damaged or unreadable. The files lie in the folder \`media-copies\` beside the archive, so copy the whole backup directory. To restore without those files, add --skip-damaged-media`)
};

export const media_copy_failed = /** @type {(inputs: Media_Copy_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`the database is restored and quarantined (restore epoch ${i?.epoch}), but copying media failed: ${i?.reason}`)
};

export const media_key_forget_done = /** @type {(inputs: Media_Key_Forget_DoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`media key ${i?.version} is given up. Start Kronaut again: docker compose up -d --force-recreate app media broker backup. It looks at every file and marks those that don't open as damaged.`)
};

export const media_key_forget_plan = /** @type {(inputs: Media_Key_Forget_PlanInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`this would give up media key ${i?.version} for good. Every photo and video that only this key opens shows as damaged until someone uploads it again; posts, texts and settings stay. Add --yes to do it.`)
};

export const media_key_not_in_backup = /** @type {(inputs: Media_Key_Not_In_BackupInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`this backup names no media key ${i?.version}, so nothing was restored`)
};

export const media_key_not_lost = /** @type {(inputs: Media_Key_Not_LostInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`media key ${i?.version} is there and opens its files, so it isn't lost; nothing was changed`)
};

export const media_key_server_running = /** @type {(inputs: Media_Key_Server_RunningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut is still running, so nothing was changed. Stop everything but the database: docker compose stop app media broker backup`)
};

export const media_key_unknown = /** @type {(inputs: Media_Key_UnknownInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`this database knows no media key ${i?.version}; nothing was changed`)
};

export const media_key_version_invalid = /** @type {(inputs: Media_Key_Version_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the version of a media key is a whole number from 1`)
};

export const media_keys_lacking = /** @type {(inputs: Media_Keys_LackingInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`media key ${i?.versions} of this backup is missing from ${i?.dir}, or another key lies in its place, so nothing was restored. Bring back the file ${i?.versions} from your copy of the secrets. Only when the key is lost for good, and the files with it, add --lost-media-key with its number`);
	return /** @type {LocalizedString} */ (`the media keys ${i?.versions} of this backup are missing from ${i?.dir}, or other keys lie in their place, so nothing was restored. Bring back these files from your copy of the secrets. Only when a key is lost for good, and the files with it, add --lost-media-key with its number, once for each`)
};

export const media_list_invalid = /** @type {(inputs: Media_List_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the archive's list of media files is damaged`)
};

export const media_mode = /** @type {(inputs: Media_ModeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`expected \`media forget-key\` or \`media open\``)
};

export const media_open_done = /** @type {(inputs: Media_Open_DoneInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} media file written to ${i?.out}`);
	return /** @type {LocalizedString} */ (`${i?.count} media files written to ${i?.out}`)
};

export const media_open_failed = /** @type {(inputs: Media_Open_FailedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} media file could not be opened; the log above names it. Files that were written: ${i?.files}`);
	return /** @type {LocalizedString} */ (`${i?.count} media files could not be opened; the log above names them. Files that were written: ${i?.files}`)
};

export const media_open_kept = /** @type {(inputs: Media_Open_KeptInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} media file was there already and stays as it is`);
	return /** @type {LocalizedString} */ (`${i?.count} media files were there already and stay as they are`)
};

export const media_open_none = /** @type {(inputs: Media_Open_NoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`no media file was found in ${i?.from}. Check the path, and that uid 65532 can read the folder`)
};

export const never_started = /** @type {(inputs: Never_StartedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the instance has never started; start the server once, then export`)
};

export const no_migrations = /** @type {(inputs: No_MigrationsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the database has no migrations`)
};

export const no_schema = /** @type {(inputs: No_SchemaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the database holds no Kronaut schema`)
};

export const option_empty = /** @type {(inputs: Option_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.option} must not be empty`)
};

export const option_required = /** @type {(inputs: Option_RequiredInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.option} is required`)
};

export const option_too_long = /** @type {(inputs: Option_Too_LongInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.option} must be at most ${i?.count} character`);
	return /** @type {LocalizedString} */ (`${i?.option} must be at most ${i?.count} characters`)
};

export const output_exists = /** @type {(inputs: Output_ExistsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the output file already exists`)
};

export const owner_options_required = /** @type {(inputs: Owner_Options_RequiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`--email, --name and --workspace are required`)
};

export const partial_exists = /** @type {(inputs: Partial_ExistsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`a .partial file from an earlier export exists; remove it first`)
};

export const provider_app_choose = /** @type {(inputs: Provider_App_ChooseInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`this server has more than one ${i?.provider} app: ${i?.list}. Name one with --client-id; nothing was changed`)
};

export const provider_app_exists = /** @type {(inputs: Provider_App_ExistsInputs) => LocalizedString} */ (i) => {
	if (i?.provider === "bluesky") return /** @type {LocalizedString} */ (`a ${i?.provider} app is already registered: ${i?.id}; to register it again, run provider-app remove ${i?.provider} --client-id ${i?.clientId} first`);
	if (i?.provider === "instagram") return /** @type {LocalizedString} */ (`an ${i?.provider} app is already registered: ${i?.id}; to change its secret, run provider-app replace-secret ${i?.provider} --client-id ${i?.clientId}, or run provider-app remove ${i?.provider} --client-id ${i?.clientId} first to register it again`);
	if (i?.provider === "x_com") return /** @type {LocalizedString} */ (`an ${i?.provider} app is already registered: ${i?.id}; to change its secret, run provider-app replace-secret ${i?.provider} --client-id ${i?.clientId}, or run provider-app remove ${i?.provider} --client-id ${i?.clientId} first to register it again`);
	return /** @type {LocalizedString} */ (`a ${i?.provider} app is already registered: ${i?.id}; to change its secret, run provider-app replace-secret ${i?.provider} --client-id ${i?.clientId}, or run provider-app remove ${i?.provider} --client-id ${i?.clientId} first to register it again`)
};

export const provider_app_in_use = /** @type {(inputs: Provider_App_In_UseInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`a channel belongs to the ${i?.provider} app ${i?.clientId}, so it can't be removed; nothing was changed`)
};

export const provider_app_missing = /** @type {(inputs: Provider_App_MissingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`no active ${i?.provider} app is registered on this server`)
};

export const provider_app_none = /** @type {(inputs: Provider_App_NoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`no such ${i?.provider} app is registered on this server`)
};

export const provider_app_not_found = /** @type {(inputs: Provider_App_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`no provider app has this id`)
};

export const provider_app_off = /** @type {(inputs: Provider_App_OffInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`the ${i?.provider} app ${i?.clientId} is turned off; to register it again, run provider-app remove ${i?.provider} --client-id ${i?.clientId} first`)
};

export const provider_app_second = /** @type {(inputs: Provider_App_SecondInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`the ${i?.provider} app ${i?.clientId} is active, and with a second active app nobody could connect; nothing was changed. If ${i?.clientId} is the wrong app, remove it first. Otherwise connect the channels of the other app again; the new connection uses ${i?.clientId}`)
};

export const provider_unsupported = /** @type {(inputs: Provider_UnsupportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`only bluesky, discord, discord_bot, facebook, instagram, linkedin, pinterest, threads, tiktok, x_com or youtube can be registered`)
};

export const provider_without_secret = /** @type {(inputs: Provider_Without_SecretInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`a ${i?.provider} app has no secret to replace`)
};

export const release_again = /** @type {(inputs: Release_AgainInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`have owners and admins confirm, review the held posts, then run \`kronaut release\` again`)
};

export const release_marked_copy = /** @type {(inputs: Release_Marked_CopyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`this database belonged to another installation, so it now counts as restored and nothing was released yet`)
};

export const release_needs_migrate = /** @type {(inputs: Release_Needs_MigrateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the database is older than this version, so nothing was released. Run \`kronaut migrate\` first`)
};

export const restore_check_people = /** @type {(inputs: Restore_Check_PeopleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`every session and every review link has ended, and API keys, agents, standing approvals and webhooks are paused until an owner or admin confirms each one in the app. Send clients new links. Ask people to check their second factor, and to change any password that leaked after this backup was made`)
};

export const restore_deletions = /** @type {(inputs: Restore_DeletionsInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`what was deleted after the backup is back. Run \`kronaut deletions list\` after \`kronaut migrate\` and before \`kronaut release\`, and add --file <backup dir>/${i?.file} if the data volume is new. A deletion that was undone after the backup can be undone again until ${i?.date}, also while publishing is paused`)
};

export const restore_needs_migrate = /** @type {(inputs: Restore_Needs_MigrateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`publishing is paused, but the restored database is older than this version, so old sessions, review links, API keys, agents or webhooks may still work. Run \`kronaut migrate\`, then \`kronaut restore-complete\` again`)
};

export const restored_no_state = /** @type {(inputs: Restored_No_StateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the restored database has no instance state`)
};

export const restored_unread = /** @type {(inputs: Restored_UnreadInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`the database is restored and quarantined, but it could not be read, so the media files are missing: ${i?.reason}`)
};

export const review_state_invalid = /** @type {(inputs: Review_State_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the review state must be unknown, development, in_review, approved or limited`)
};

export const secret_stdin_empty = /** @type {(inputs: Secret_Stdin_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the app secret on stdin is empty`)
};

export const secret_stdin_lines = /** @type {(inputs: Secret_Stdin_LinesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the app secret on stdin must be one line`)
};

export const secret_stdin_tty = /** @type {(inputs: Secret_Stdin_TtyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`pipe the app secret on stdin`)
};

export const setup_link_has_factor = /** @type {(inputs: Setup_Link_Has_FactorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`this account has a second factor already; clear it first if the person lost it`)
};

export const setup_link_no_password = /** @type {(inputs: Setup_Link_No_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`this account has no password yet; run \`kronaut user reset-password <email>\` instead`)
};

export const slug_invalid = /** @type {(inputs: Slug_InvalidInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`--slug must match ${i?.pattern}`)
};

export const slug_underivable = /** @type {(inputs: Slug_UnderivableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`cannot derive a slug from the workspace name; pass --slug`)
};

export const target_db_not_empty = /** @type {(inputs: Target_Db_Not_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the target database is not empty`)
};

export const target_media_not_empty = /** @type {(inputs: Target_Media_Not_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the target media directory is not empty`)
};

export const timezone_invalid = /** @type {(inputs: Timezone_InvalidInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.option} must be an IANA time zone`)
};

export const tool_failed = /** @type {(inputs: Tool_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.tool} failed`)
};

export const tool_missing = /** @type {(inputs: Tool_MissingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.tool} was not found on PATH`)
};

export const tool_stopped_reading = /** @type {(inputs: Tool_Stopped_ReadingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.tool} stopped reading`)
};

export const tool_version = /** @type {(inputs: Tool_VersionInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.tool} must be PostgreSQL ${i?.major}, found ${i?.found}`)
};

export const tool_version_unknown = /** @type {(inputs: Tool_Version_UnknownInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.tool} must be PostgreSQL ${i?.major}, found an unknown version`)
};

export const unexpected_error = /** @type {(inputs: Unexpected_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`an unexpected error`)
};

export const unknown_command = /** @type {(inputs: Unknown_CommandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`unknown command`)
};

export const unknown_key_command = /** @type {(inputs: Unknown_Key_CommandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`unknown provider-app key command`)
};

export const unknown_provider_app_command = /** @type {(inputs: Unknown_Provider_App_CommandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`unknown provider-app command`)
};

export const unknown_user_command = /** @type {(inputs: Unknown_User_CommandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`unknown user command`)
};

export const usage_app_secret_stdin = /** @type {(inputs: Usage_App_Secret_StdinInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`app secret on stdin`)
};

export const usage_bot_token_stdin = /** @type {(inputs: Usage_Bot_Token_StdinInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`client secret, then bot token, one per line on stdin`)
};

export const usage_client_secret_stdin = /** @type {(inputs: Usage_Client_Secret_StdinInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`client secret on stdin`)
};

export const usage_replace_secret_stdin = /** @type {(inputs: Usage_Replace_Secret_StdinInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the same secrets on stdin as for register`)
};

export const usage_title = /** @type {(inputs: Usage_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`usage:`)
};

export const user_email_taken = /** @type {(inputs: User_Email_TakenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`a user with this email already exists`)
};

export const user_not_found = /** @type {(inputs: User_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`no active user has this email`)
};

export const workspace_delete_done = /** @type {(inputs: Workspace_Delete_DoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`the workspace "${i?.name}" is closed and will be deleted for good after ${i?.date}. Until then: kronaut workspace undo-deletion ${i?.id} --yes`)
};

export const workspace_delete_plan = /** @type {(inputs: Workspace_Delete_PlanInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`this would close the workspace "${i?.name}" (${i?.id}) now and delete it for good after ${i?.date}. Add --yes to do it.`)
};

export const workspace_export_running = /** @type {(inputs: Workspace_Export_RunningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`an export of this workspace is still being made; try again when it is done`)
};

export const workspace_id_invalid = /** @type {(inputs: Workspace_Id_InvalidInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`the workspace id must be a UUID or start with ${i?.prefix}`)
};

export const workspace_mode = /** @type {(inputs: Workspace_ModeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`expected \`workspace delete\` or \`workspace undo-deletion\``)
};

export const workspace_no_owner = /** @type {(inputs: Workspace_No_OwnerInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`this workspace has no owner, so it cannot be opened again`)
};

export const workspace_not_closed = /** @type {(inputs: Workspace_Not_ClosedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`no closed workspace has this id`)
};

export const workspace_not_open = /** @type {(inputs: Workspace_Not_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`no open workspace has this id`)
};

export const workspace_slug_taken = /** @type {(inputs: Workspace_Slug_TakenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`a workspace with this slug already exists; pass another --slug`)
};

export const workspace_undo_done = /** @type {(inputs: Workspace_Undo_DoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`the workspace "${i?.name}" is open again. Canceled posts: ${i?.posts}, of these evergreen: ${i?.evergreen}. Feeds stay paused.`)
};

export const workspace_undo_plan = /** @type {(inputs: Workspace_Undo_PlanInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`this would open the workspace "${i?.name}" (${i?.id}) again. Posts that were scheduled stay canceled, and feeds stay paused. Add --yes to do it.`)
};

export const workspace_undo_too_late = /** @type {(inputs: Workspace_Undo_Too_LateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`the 7 days to undo this deletion are over`)
};

export const wrong_argument_count = /** @type {(inputs: Wrong_Argument_CountInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`wrong number of arguments`)
};