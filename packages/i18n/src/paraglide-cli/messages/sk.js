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
	return /** @type {LocalizedString} */ (`účet neexistuje: ${i?.email}`)
};

export const archive_changed = /** @type {(inputs: Archive_ChangedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`archív sa počas importu zmenil`)
};

export const archive_corrupt = /** @type {(inputs: Archive_CorruptInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`archív je poškodený alebo neúplný`)
};

export const archive_dump_first = /** @type {(inputs: Archive_Dump_FirstInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`db.dump musí byť prvou položkou archívu`)
};

export const archive_incomplete = /** @type {(inputs: Archive_IncompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`v archíve chýba db.dump alebo manifest.json`)
};

export const archive_manifest_last = /** @type {(inputs: Archive_Manifest_LastInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`manifest.json musí byť poslednou položkou archívu`)
};

export const archive_media_mismatch = /** @type {(inputs: Archive_Media_MismatchInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`mediálne súbory v archíve nezodpovedajú manifestu`)
};

export const archive_missing_dump = /** @type {(inputs: Archive_Missing_DumpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`v archíve chýba db.dump`)
};

export const archive_missing_manifest = /** @type {(inputs: Archive_Missing_ManifestInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`v archíve chýba manifest.json`)
};

export const archive_non_regular = /** @type {(inputs: Archive_Non_RegularInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`archív obsahuje položku, ktorá nie je bežný súbor`)
};

export const archive_not_file = /** @type {(inputs: Archive_Not_FileInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`archív nie je bežný súbor`)
};

export const archive_outside_whitelist = /** @type {(inputs: Archive_Outside_WhitelistInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`archív obsahuje nepovolenú položku`)
};

export const archive_repeats_dump = /** @type {(inputs: Archive_Repeats_DumpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`db.dump sa v archíve opakuje`)
};

export const archive_repeats_media = /** @type {(inputs: Archive_Repeats_MediaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`mediálny súbor sa v archíve opakuje`)
};

export const archive_undecryptable = /** @type {(inputs: Archive_UndecryptableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`archív sa nedá dešifrovať: nesprávna identita alebo nejde o súbor age`)
};

export const archive_unopenable = /** @type {(inputs: Archive_UnopenableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`súbor archívu sa nedá otvoriť`)
};

export const backup_copies_unsafe = /** @type {(inputs: Backup_Copies_UnsafeInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`záloha ${i?.file} je hotová, ale kópia ${i?.count} mediálneho súboru môže byť poškodená alebo chýbať. Súbor je uvedený v logu; skontrolujte disk a voľné miesto v priečinku so zálohami`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`záloha ${i?.file} je hotová, ale kópie ${i?.count} mediálnych súborov môžu byť poškodené alebo chýbať. Súbory sú uvedené v logu; skontrolujte disk a voľné miesto v priečinku so zálohami`);
	return /** @type {LocalizedString} */ (`záloha ${i?.file} je hotová, ale kópie ${i?.count} mediálnych súborov môžu byť poškodené alebo chýbať. Súbory sú uvedené v logu; skontrolujte disk a voľné miesto v priečinku so zálohami`)
};

export const backup_lock_lost = /** @type {(inputs: Backup_Lock_LostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`spojenie s databázou sa prerušilo, takže mohla začať iná záloha; skúste to znova`)
};

export const backup_mode = /** @type {(inputs: Backup_ModeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`očakáva sa \`backup run\` alebo \`backup schedule\``)
};

export const backup_no_room = /** @type {(inputs: Backup_No_RoomInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`na túto zálohu nie je na disku dosť miesta: s rezervou potrebuje ${i?.needed} a voľných je ${i?.free}. Nič sa nezmenilo; uvoľnite miesto a spustite ju znova`)
};

export const backup_running = /** @type {(inputs: Backup_RunningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`ešte beží iná záloha alebo import; skúste to znova, keď sa skončí`)
};

export const backup_time_invalid = /** @type {(inputs: Backup_Time_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`KRONAUT_BACKUP_TIME musí mať tvar HH:MM (24-hodinový čas)`)
};

export const bluesky_client_id = /** @type {(inputs: Bluesky_Client_IdInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`bluesky nepoužíva --client-id`)
};

export const bot_token_stdin_lines = /** @type {(inputs: Bot_Token_Stdin_LinesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`na stdin pošlite tajný kľúč klienta a token bota, každý na samostatnom riadku`)
};

export const client_id_taken = /** @type {(inputs: Client_Id_TakenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`toto client id už na tomto serveri používa vlastná aplikácia pracovného priestoru`)
};

export const config_error = /** @type {(inputs: Config_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`chyba v konfigurácii`)
};

export const db_url_invalid = /** @type {(inputs: Db_Url_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`URL databázy nie je platná adresa postgres://`)
};

export const db_url_password = /** @type {(inputs: Db_Url_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`URL databázy obsahuje poškodené heslo`)
};

export const deletions_after = /** @type {(inputs: Deletions_AfterInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.id}, odstráni sa po ${i?.date}`)
};

export const deletions_back = /** @type {(inputs: Deletions_BackInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Otvorené, hoci záznam o odstráneniach hovorí inak:`)
};

export const deletions_back_deleted = /** @type {(inputs: Deletions_Back_DeletedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.id}, odstránené ${i?.date}`)
};

export const deletions_back_requested = /** @type {(inputs: Deletions_Back_RequestedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.id}, o odstránenie požiadané ${i?.date}`)
};

export const deletions_closed = /** @type {(inputs: Deletions_ClosedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatvorené, ešte neodstránené:`)
};

export const deletions_file_unreadable = /** @type {(inputs: Deletions_File_UnreadableInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`súbor ${i?.path} sa nedá prečítať`)
};

export const deletions_line_unreadable = /** @type {(inputs: Deletions_Line_UnreadableInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.path}: riadok ${i?.line} sa nedá prečítať`)
};

export const deletions_log_incomplete = /** @type {(inputs: Deletions_Log_IncompleteInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Záznam o odstráneniach na tomto serveri nesiaha po prvé odstránenie. Staršie môžu byť len v kópii pri zálohách: pridajte --file <priečinok so zálohami>/${i?.file}`)
};

export const deletions_mode = /** @type {(inputs: Deletions_ModeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`zadajte \`deletions list\``)
};

export const deletions_none = /** @type {(inputs: Deletions_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`nič`)
};

export const deletions_receipts = /** @type {(inputs: Deletions_ReceiptsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Natrvalo odstránené:`)
};

export const deletions_repeat = /** @type {(inputs: Deletions_RepeatInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Po obnove ich zopakujte týmito príkazmi v tomto poradí. Kým nepridáte --yes, každý len povie, čo by urobil:`)
};

export const deletions_reviewer = /** @type {(inputs: Deletions_ReviewerInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.address} v ${i?.id}, vymazanie ${i?.date}`)
};

export const deletions_reviewer_closed = /** @type {(inputs: Deletions_Reviewer_ClosedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`pracovný priestor je zatvorený, takže iba ak sa znova otvorí`)
};

export const deletions_reviewers = /** @type {(inputs: Deletions_ReviewersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vymazaní recenzenti, ktorí sú späť. Vlastník alebo správca priestoru ich znova vymaže v Nastavenia → Odkazy na posúdenie:`)
};

export const deletions_since_invalid = /** @type {(inputs: Deletions_Since_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`--since musí byť dátum v tvare 2026-12-31`)
};

export const deletions_unconfirmed = /** @type {(inputs: Deletions_UnconfirmedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`nepotvrdené, najprv overte`)
};

export const deletions_undone = /** @type {(inputs: Deletions_UndoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`podľa záznamu zrušené`)
};

export const email_invalid = /** @type {(inputs: Email_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`--email musí byť e-mailová adresa`)
};

export const expected_one_archive = /** @type {(inputs: Expected_One_ArchiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`zadajte práve jeden súbor archívu`)
};

export const expected_one_email = /** @type {(inputs: Expected_One_EmailInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`zadajte práve jeden e-mail`)
};

export const expected_one_provider = /** @type {(inputs: Expected_One_ProviderInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`zadajte práve jednu sieť`)
};

export const expected_review_args = /** @type {(inputs: Expected_Review_ArgsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`zadajte sieť a stav posúdenia`)
};

export const factor_cleared = /** @type {(inputs: Factor_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`druhý faktor je zrušený a všetky relácie tejto osoby sú ukončené; na prihlásenie jej teraz stačí heslo`)
};

export const factor_guessed = /** @type {(inputs: Factor_GuessedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`niekto hádal kódy tejto osoby, takže pozná jej heslo; nič sa nezmenilo. Spustite \`kronaut user reset-password <email>\`, počkajte, kým si osoba nastaví nové heslo, a potom spustite tento príkaz znova`)
};

export const factor_link_failed = /** @type {(inputs: Factor_Link_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`odkaz na nastavenie sa nepodarilo vytvoriť; spustite \`kronaut user second-factor-link <email>\``)
};

export const factor_link_hint = /** @type {(inputs: Factor_Link_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`nový si môže nastaviť týmto odkazom, raz a do 15 minút; bude potrebovať svoje heslo`)
};

export const factor_mail_failed = /** @type {(inputs: Factor_Mail_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`e-mail sa nepodarilo zaradiť na odoslanie; povedzte tejto osobe sami, že jej druhý faktor bol zrušený`)
};

export const first_password_mail = /** @type {(inputs: First_Password_MailInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`ak tento server vie posielať e-maily, táto osoba dostane aj vlastný odkaz e-mailom, platný 3 dni; ak nie, alebo ak je jej adresa v KRONAUT_INSTANCE_ADMINS, pošlite jej tento, funguje raz a platí 15 minút`)
};

export const identity_empty = /** @type {(inputs: Identity_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`súbor s identitou neobsahuje žiadnu identitu age`)
};

export const identity_invalid = /** @type {(inputs: Identity_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`súbor s identitou obsahuje neplatnú identitu age`)
};

export const identity_unreadable = /** @type {(inputs: Identity_UnreadableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`súbor s identitou sa nedá prečítať`)
};

export const import_done = /** @type {(inputs: Import_DoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`epocha obnovy ${i?.epoch}; uverejňovanie je pozastavené v karanténe po obnove`)
};

export const import_media_skipped = /** @type {(inputs: Import_Media_SkippedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} mediálny súbor v zálohe chýbal alebo bol poškodený a neobnovil sa; jeho názov je v zázname vyššie`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} mediálne súbory v zálohe chýbali alebo boli poškodené a neobnovili sa; ich názvy sú v zázname vyššie`);
	return /** @type {LocalizedString} */ (`${i?.count} mediálnych súborov v zálohe chýbalo alebo bolo poškodených a neobnovilo sa; ich názvy sú v zázname vyššie`)
};

export const import_next = /** @type {(inputs: Import_NextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`spustite \`kronaut migrate\`, nechajte vlastníkov a administrátorov potvrdiť v aplikácii API kľúče, agentov, trvalé schválenia a webhooky, skontrolujte príspevky v karanténe a potom spustite \`kronaut release\``)
};

export const key_active = /** @type {(inputs: Key_ActiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`aktívny kľúč sa nedá zmazať; najprv aktivujte kľúč v stave next`)
};

export const key_in_use = /** @type {(inputs: Key_In_UseInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`kľúč ${i?.kid} ešte podpisuje prístupové údaje pripojených kanálov; pred zmazaním kľúča ich musíte znova pripojiť alebo odpojiť`)
};

export const key_not_found = /** @type {(inputs: Key_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`táto aplikácia nemá kľúč s týmto kid`)
};

export const key_not_next = /** @type {(inputs: Key_Not_NextInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`aktivovať sa dá len kľúč v stave next; tento je v stave ${i?.status}`)
};

export const key_recently_retired = /** @type {(inputs: Key_Recently_RetiredInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`kľúč ${i?.kid} bol vyradený pred menej ako ${i?.count} minútou; pripojenia kanálov začaté pred výmenou kľúča ho ešte môžu potrebovať`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`kľúč ${i?.kid} bol vyradený pred menej ako ${i?.count} minúty; pripojenia kanálov začaté pred výmenou kľúča ho ešte môžu potrebovať`);
	return /** @type {LocalizedString} */ (`kľúč ${i?.kid} bol vyradený pred menej ako ${i?.count} minútami; pripojenia kanálov začaté pred výmenou kľúča ho ešte môžu potrebovať`)
};

export const keyring_missing = /** @type {(inputs: Keyring_MissingInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`v sade kľúčov chýba verzia KEK ${i?.versions}; pred importom nastavte KRONAUT_KEK_<n>`);
	return /** @type {LocalizedString} */ (`v sade kľúčov chýbajú verzie KEK ${i?.versions}; pred importom nastavte KRONAUT_KEK_<n> pre každú z nich`)
};

export const locale_invalid = /** @type {(inputs: Locale_InvalidInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.option} musí byť jedna z hodnôt ${i?.locales}`)
};

export const manifest_invalid_json = /** @type {(inputs: Manifest_Invalid_JsonInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`manifest.json nie je platný JSON`)
};

export const manifest_too_large = /** @type {(inputs: Manifest_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`manifest.json je príliš veľký`)
};

export const manifest_wrong_format = /** @type {(inputs: Manifest_Wrong_FormatInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`manifest.json nie je manifest formátu ${i?.format}`)
};

export const media_copies_damaged = /** @type {(inputs: Media_Copies_DamagedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} mediálny súbor tejto zálohy z ${i?.total} chýba, je poškodený alebo sa nedá prečítať. Súbory sú v priečinku \`media-copies\` vedľa archívu, preto skopírujte celý priečinok so zálohami. Ak chcete obnoviť dáta bez tohto súboru, pridajte --skip-damaged-media`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} mediálne súbory tejto zálohy z ${i?.total} chýbajú, sú poškodené alebo sa nedajú prečítať. Súbory sú v priečinku \`media-copies\` vedľa archívu, preto skopírujte celý priečinok so zálohami. Ak chcete obnoviť dáta bez týchto súborov, pridajte --skip-damaged-media`);
	return /** @type {LocalizedString} */ (`${i?.count} mediálnych súborov tejto zálohy z ${i?.total} chýba, je poškodených alebo sa nedá prečítať. Súbory sú v priečinku \`media-copies\` vedľa archívu, preto skopírujte celý priečinok so zálohami. Ak chcete obnoviť dáta bez týchto súborov, pridajte --skip-damaged-media`)
};

export const media_copy_failed = /** @type {(inputs: Media_Copy_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`databáza je obnovená a v karanténe (epocha obnovy ${i?.epoch}), ale kopírovanie médií zlyhalo: ${i?.reason}`)
};

export const media_key_forget_done = /** @type {(inputs: Media_Key_Forget_DoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`kľúča médií ${i?.version} sa Kronaut vzdal. Spustite Kronaut znova: docker compose up -d --force-recreate app media broker backup. Prezrie všetky súbory a tie, ktoré sa nedajú otvoriť, označí ako poškodené.`)
};

export const media_key_forget_plan = /** @type {(inputs: Media_Key_Forget_PlanInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`tento príkaz by sa navždy vzdal kľúča médií ${i?.version}. Každá fotka a každé video, ktoré otvorí len tento kľúč, sa bude zobrazovať ako poškodené, kým ho niekto nenahrá znova; príspevky, texty a nastavenia zostanú. Ak to chcete urobiť, pridajte --yes.`)
};

export const media_key_not_in_backup = /** @type {(inputs: Media_Key_Not_In_BackupInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`táto záloha neuvádza kľúč médií ${i?.version}, preto sa nič neobnovilo`)
};

export const media_key_not_lost = /** @type {(inputs: Media_Key_Not_LostInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`kľúč médií ${i?.version} je na mieste a svoje súbory otvára, takže nie je stratený; nič sa nezmenilo`)
};

export const media_key_server_running = /** @type {(inputs: Media_Key_Server_RunningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut ešte beží, preto sa nič nezmenilo. Zastavte všetko okrem databázy: docker compose stop app media broker backup`)
};

export const media_key_unknown = /** @type {(inputs: Media_Key_UnknownInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`táto databáza nepozná kľúč médií ${i?.version}; nič sa nezmenilo`)
};

export const media_key_version_invalid = /** @type {(inputs: Media_Key_Version_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`verzia kľúča médií je celé číslo od 1`)
};

export const media_keys_lacking = /** @type {(inputs: Media_Keys_LackingInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`kľúč médií ${i?.versions} tejto zálohy v priečinku ${i?.dir} chýba alebo je na jeho mieste iný, preto sa nič neobnovilo. Vráťte súbor ${i?.versions} zo svojej kópie tajných údajov. Len ak je kľúč navždy stratený a súbory s ním, pridajte --lost-media-key s jeho číslom`);
	return /** @type {LocalizedString} */ (`kľúče médií ${i?.versions} tejto zálohy v priečinku ${i?.dir} chýbajú alebo sú na ich mieste iné, preto sa nič neobnovilo. Vráťte tieto súbory zo svojej kópie tajných údajov. Len ak je kľúč navždy stratený a súbory s ním, pridajte --lost-media-key s jeho číslom, za každý kľúč raz`)
};

export const media_list_invalid = /** @type {(inputs: Media_List_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`zoznam mediálnych súborov v archíve je poškodený`)
};

export const media_mode = /** @type {(inputs: Media_ModeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`zadajte \`media forget-key\` alebo \`media open\``)
};

export const media_open_done = /** @type {(inputs: Media_Open_DoneInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} mediálny súbor zapísaný do ${i?.out}`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} mediálne súbory zapísané do ${i?.out}`);
	return /** @type {LocalizedString} */ (`${i?.count} mediálnych súborov zapísaných do ${i?.out}`)
};

export const media_open_failed = /** @type {(inputs: Media_Open_FailedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} mediálny súbor sa nedal otvoriť; jeho názov je v zázname vyššie. Počet zapísaných súborov: ${i?.files}`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} mediálne súbory sa nedali otvoriť; ich názvy sú v zázname vyššie. Počet zapísaných súborov: ${i?.files}`);
	return /** @type {LocalizedString} */ (`${i?.count} mediálnych súborov sa nedalo otvoriť; ich názvy sú v zázname vyššie. Počet zapísaných súborov: ${i?.files}`)
};

export const media_open_kept = /** @type {(inputs: Media_Open_KeptInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} mediálny súbor tam už bol a ostáva, ako je`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} mediálne súbory tam už boli a ostávajú, ako sú`);
	return /** @type {LocalizedString} */ (`${i?.count} mediálnych súborov tam už bolo a ostáva, ako je`)
};

export const media_open_none = /** @type {(inputs: Media_Open_NoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`v priečinku ${i?.from} sa nenašiel žiadny súbor médií. Skontrolujte cestu a či priečinok môže čítať uid 65532`)
};

export const never_started = /** @type {(inputs: Never_StartedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`inštancia sa ešte nikdy nespustila; spustite raz server a potom exportujte`)
};

export const no_migrations = /** @type {(inputs: No_MigrationsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`databáza nemá žiadne migrácie`)
};

export const no_schema = /** @type {(inputs: No_SchemaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`databáza neobsahuje schému Kronautu`)
};

export const option_empty = /** @type {(inputs: Option_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`hodnota ${i?.option} nesmie byť prázdna`)
};

export const option_required = /** @type {(inputs: Option_RequiredInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`zadajte ${i?.option}`)
};

export const option_too_long = /** @type {(inputs: Option_Too_LongInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`hodnota ${i?.option} môže mať najviac ${i?.count} znak`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`hodnota ${i?.option} môže mať najviac ${i?.count} znaky`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`hodnota ${i?.option} môže mať najviac ${i?.count} znaku`);
	return /** @type {LocalizedString} */ (`hodnota ${i?.option} môže mať najviac ${i?.count} znakov`)
};

export const output_exists = /** @type {(inputs: Output_ExistsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`výstupný súbor už existuje`)
};

export const owner_options_required = /** @type {(inputs: Owner_Options_RequiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`zadajte --email, --name aj --workspace`)
};

export const partial_exists = /** @type {(inputs: Partial_ExistsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`existuje súbor .partial z predchádzajúceho exportu; najprv ho odstráňte`)
};

export const provider_app_choose = /** @type {(inputs: Provider_App_ChooseInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`tento server má pre ${i?.provider} viac aplikácií: ${i?.list}. Uveďte jednu z nich cez --client-id; nič sa nezmenilo`)
};

export const provider_app_exists = /** @type {(inputs: Provider_App_ExistsInputs) => LocalizedString} */ (i) => {
	if (i?.provider === "bluesky") return /** @type {LocalizedString} */ (`aplikácia pre ${i?.provider} je už zaregistrovaná: ${i?.id}; ak ju chcete zaregistrovať znova, najprv spustite provider-app remove ${i?.provider} --client-id ${i?.clientId}`);
	return /** @type {LocalizedString} */ (`aplikácia pre ${i?.provider} je už zaregistrovaná: ${i?.id}; tajný kľúč vymeníte príkazom provider-app replace-secret ${i?.provider} --client-id ${i?.clientId}, a ak ju chcete zaregistrovať znova, najprv spustite provider-app remove ${i?.provider} --client-id ${i?.clientId}`)
};

export const provider_app_in_use = /** @type {(inputs: Provider_App_In_UseInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`k aplikácii ${i?.clientId} pre ${i?.provider} patrí kanál, preto ju nemožno odstrániť; nič sa nezmenilo`)
};

export const provider_app_missing = /** @type {(inputs: Provider_App_MissingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`na tomto serveri nie je zaregistrovaná žiadna aktívna aplikácia pre ${i?.provider}`)
};

export const provider_app_none = /** @type {(inputs: Provider_App_NoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`taká aplikácia pre ${i?.provider} nie je na tomto serveri zaregistrovaná`)
};

export const provider_app_not_found = /** @type {(inputs: Provider_App_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`žiadna aplikácia siete nemá toto id`)
};

export const provider_app_off = /** @type {(inputs: Provider_App_OffInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`aplikácia ${i?.clientId} pre ${i?.provider} je vypnutá; ak ju chcete zaregistrovať znova, najprv spustite provider-app remove ${i?.provider} --client-id ${i?.clientId}`)
};

export const provider_app_second = /** @type {(inputs: Provider_App_SecondInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`aplikácia ${i?.clientId} pre ${i?.provider} je aktívna a pri dvoch aktívnych aplikáciách by sa nikto nemohol pripojiť; nič sa nezmenilo. Ak je ${i?.clientId} nesprávna aplikácia, najprv ju odstráňte. Inak znova pripojte kanály druhej aplikácie; nové pripojenie použije ${i?.clientId}`)
};

export const provider_unsupported = /** @type {(inputs: Provider_UnsupportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`zaregistrovať sa dá len bluesky, discord, discord_bot, facebook, instagram, linkedin, pinterest, threads, tiktok, x_com alebo youtube`)
};

export const provider_without_secret = /** @type {(inputs: Provider_Without_SecretInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`aplikácia pre ${i?.provider} nemá tajný kľúč, ktorý by sa dal vymeniť`)
};

export const release_again = /** @type {(inputs: Release_AgainInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`nechajte vlastníkov a administrátorov potvrdiť prístupy, skontrolujte pozastavené príspevky a potom znova spustite \`kronaut release\``)
};

export const release_marked_copy = /** @type {(inputs: Release_Marked_CopyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`táto databáza patrila inej inštalácii, preto sa teraz považuje za obnovenú a zatiaľ sa nič neuvoľnilo`)
};

export const release_needs_migrate = /** @type {(inputs: Release_Needs_MigrateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`databáza je staršia ako táto verzia, preto sa nič neuvoľnilo. Najprv spustite \`kronaut migrate\``)
};

export const restore_check_people = /** @type {(inputs: Restore_Check_PeopleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`všetky relácie aj odkazy na posúdenie sú ukončené a API kľúče, agenti, trvalé schválenia a webhooky sú pozastavené, kým ich vlastník alebo administrátor jednotlivo nepotvrdí v aplikácii. Pošlite klientom nové odkazy. Požiadajte ľudí, aby si skontrolovali druhý faktor a zmenili heslo, ktoré uniklo po vytvorení tejto zálohy`)
};

export const restore_deletions = /** @type {(inputs: Restore_DeletionsInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`čo sa odstránilo po zálohe, je späť. Po \`kronaut migrate\` a pred \`kronaut release\` spustite \`kronaut deletions list\`, a ak je dátový zväzok nový, pridajte --file <priečinok so zálohami>/${i?.file}. Odstránenie, ktoré niekto zrušil až po zálohe, môžete znova zrušiť do ${i?.date}, aj keď je uverejňovanie pozastavené`)
};

export const restore_needs_migrate = /** @type {(inputs: Restore_Needs_MigrateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`uverejňovanie je pozastavené, ale obnovená databáza je staršia ako táto verzia, takže staré relácie, odkazy na posúdenie, API kľúče, agenti alebo webhooky môžu stále fungovať. Spustite \`kronaut migrate\` a potom znova \`kronaut restore-complete\``)
};

export const restored_no_state = /** @type {(inputs: Restored_No_StateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`obnovená databáza nemá stav inštancie`)
};

export const restored_unread = /** @type {(inputs: Restored_UnreadInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`databáza je obnovená a v karanténe, ale nedala sa prečítať, takže súbory médií chýbajú: ${i?.reason}`)
};

export const review_state_invalid = /** @type {(inputs: Review_State_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`stav posúdenia musí byť unknown, development, in_review, approved alebo limited`)
};

export const secret_stdin_empty = /** @type {(inputs: Secret_Stdin_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`tajný kľúč aplikácie na stdin je prázdny`)
};

export const secret_stdin_lines = /** @type {(inputs: Secret_Stdin_LinesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`tajný kľúč aplikácie na stdin musí byť na jednom riadku`)
};

export const secret_stdin_tty = /** @type {(inputs: Secret_Stdin_TtyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`pošlite tajný kľúč aplikácie rúrou na stdin`)
};

export const setup_link_has_factor = /** @type {(inputs: Setup_Link_Has_FactorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`tento účet už druhý faktor má; ak ho osoba stratila, najprv ho zrušte`)
};

export const setup_link_no_password = /** @type {(inputs: Setup_Link_No_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`tento účet ešte nemá heslo; spustite radšej \`kronaut user reset-password <email>\``)
};

export const slug_invalid = /** @type {(inputs: Slug_InvalidInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`--slug musí zodpovedať vzoru ${i?.pattern}`)
};

export const slug_underivable = /** @type {(inputs: Slug_UnderivableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`z názvu pracovného priestoru sa nedá odvodiť slug; zadajte --slug`)
};

export const target_db_not_empty = /** @type {(inputs: Target_Db_Not_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`cieľová databáza nie je prázdna`)
};

export const target_media_not_empty = /** @type {(inputs: Target_Media_Not_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`cieľový priečinok médií nie je prázdny`)
};

export const timezone_invalid = /** @type {(inputs: Timezone_InvalidInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.option} musí byť časové pásmo IANA`)
};

export const tool_failed = /** @type {(inputs: Tool_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.tool} zlyhal`)
};

export const tool_missing = /** @type {(inputs: Tool_MissingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.tool} sa v PATH nenašiel`)
};

export const tool_stopped_reading = /** @type {(inputs: Tool_Stopped_ReadingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.tool} prestal čítať vstup`)
};

export const tool_version = /** @type {(inputs: Tool_VersionInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.tool} musí byť PostgreSQL ${i?.major}, nájdená verzia je ${i?.found}`)
};

export const tool_version_unknown = /** @type {(inputs: Tool_Version_UnknownInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.tool} musí byť PostgreSQL ${i?.major}, verziu sa nepodarilo zistiť`)
};

export const unexpected_error = /** @type {(inputs: Unexpected_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`neočakávaná chyba`)
};

export const unknown_command = /** @type {(inputs: Unknown_CommandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`neznámy príkaz`)
};

export const unknown_key_command = /** @type {(inputs: Unknown_Key_CommandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`neznámy podpríkaz príkazu provider-app key`)
};

export const unknown_provider_app_command = /** @type {(inputs: Unknown_Provider_App_CommandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`neznámy podpríkaz príkazu provider-app`)
};

export const unknown_user_command = /** @type {(inputs: Unknown_User_CommandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`neznámy podpríkaz príkazu user`)
};

export const usage_app_secret_stdin = /** @type {(inputs: Usage_App_Secret_StdinInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`tajný kľúč aplikácie na stdin`)
};

export const usage_bot_token_stdin = /** @type {(inputs: Usage_Bot_Token_StdinInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`tajný kľúč klienta a pod ním token bota, každý na vlastnom riadku na stdin`)
};

export const usage_client_secret_stdin = /** @type {(inputs: Usage_Client_Secret_StdinInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`tajný kľúč klienta na stdin`)
};

export const usage_replace_secret_stdin = /** @type {(inputs: Usage_Replace_Secret_StdinInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`rovnaké tajné kľúče na stdin ako pri register`)
};

export const usage_title = /** @type {(inputs: Usage_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`použitie:`)
};

export const user_email_taken = /** @type {(inputs: User_Email_TakenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`používateľ s týmto e-mailom už existuje`)
};

export const user_not_found = /** @type {(inputs: User_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`žiadny aktívny používateľ nemá tento e-mail`)
};

export const workspace_delete_done = /** @type {(inputs: Workspace_Delete_DoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`pracovný priestor „${i?.name}“ je zatvorený a po ${i?.date} sa natrvalo odstráni. Dovtedy to zrušíte príkazom: kronaut workspace undo-deletion ${i?.id} --yes`)
};

export const workspace_delete_plan = /** @type {(inputs: Workspace_Delete_PlanInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`tento príkaz by pracovný priestor „${i?.name}“ (${i?.id}) hneď zatvoril a po ${i?.date} natrvalo odstránil. Ak to chcete urobiť, pridajte --yes.`)
};

export const workspace_export_running = /** @type {(inputs: Workspace_Export_RunningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`export tohto pracovného priestoru sa ešte pripravuje; skúste to znova, keď bude hotový`)
};

export const workspace_id_invalid = /** @type {(inputs: Workspace_Id_InvalidInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`ID pracovného priestoru musí byť UUID alebo sa začínať na ${i?.prefix}`)
};

export const workspace_mode = /** @type {(inputs: Workspace_ModeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`zadajte \`workspace delete\` alebo \`workspace undo-deletion\``)
};

export const workspace_no_owner = /** @type {(inputs: Workspace_No_OwnerInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`tento pracovný priestor nemá vlastníka, preto ho už nemožno otvoriť`)
};

export const workspace_not_closed = /** @type {(inputs: Workspace_Not_ClosedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`žiadny zatvorený pracovný priestor nemá toto ID`)
};

export const workspace_not_open = /** @type {(inputs: Workspace_Not_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`žiadny otvorený pracovný priestor nemá toto ID`)
};

export const workspace_slug_taken = /** @type {(inputs: Workspace_Slug_TakenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`pracovný priestor s týmto slugom už existuje; zadajte iný --slug`)
};

export const workspace_undo_done = /** @type {(inputs: Workspace_Undo_DoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`pracovný priestor „${i?.name}“ je znova otvorený. Zrušené príspevky: ${i?.posts}, z toho nadčasové: ${i?.evergreen}. Zdroje RSS zostávajú pozastavené.`)
};

export const workspace_undo_plan = /** @type {(inputs: Workspace_Undo_PlanInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`tento príkaz by pracovný priestor „${i?.name}“ (${i?.id}) znova otvoril. Naplánované príspevky zostanú zrušené a zdroje RSS pozastavené. Ak to chcete urobiť, pridajte --yes.`)
};

export const workspace_undo_too_late = /** @type {(inputs: Workspace_Undo_Too_LateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`7 dní na zrušenie odstránenia už uplynulo`)
};

export const wrong_argument_count = /** @type {(inputs: Wrong_Argument_CountInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`nesprávny počet argumentov`)
};