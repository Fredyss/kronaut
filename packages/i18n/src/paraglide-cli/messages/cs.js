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
	return /** @type {LocalizedString} */ (`archiv se během importu změnil`)
};

export const archive_corrupt = /** @type {(inputs: Archive_CorruptInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`archiv je poškozený nebo neúplný`)
};

export const archive_dump_first = /** @type {(inputs: Archive_Dump_FirstInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`db.dump musí být první položkou archivu`)
};

export const archive_incomplete = /** @type {(inputs: Archive_IncompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`v archivu chybí db.dump nebo manifest.json`)
};

export const archive_manifest_last = /** @type {(inputs: Archive_Manifest_LastInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`manifest.json musí být poslední položkou archivu`)
};

export const archive_media_mismatch = /** @type {(inputs: Archive_Media_MismatchInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`mediální soubory v archivu neodpovídají manifestu`)
};

export const archive_missing_dump = /** @type {(inputs: Archive_Missing_DumpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`v archivu chybí db.dump`)
};

export const archive_missing_manifest = /** @type {(inputs: Archive_Missing_ManifestInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`v archivu chybí manifest.json`)
};

export const archive_non_regular = /** @type {(inputs: Archive_Non_RegularInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`archiv obsahuje položku, která není běžný soubor`)
};

export const archive_not_file = /** @type {(inputs: Archive_Not_FileInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`archiv není běžný soubor`)
};

export const archive_outside_whitelist = /** @type {(inputs: Archive_Outside_WhitelistInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`archiv obsahuje nepovolenou položku`)
};

export const archive_repeats_dump = /** @type {(inputs: Archive_Repeats_DumpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`db.dump se v archivu opakuje`)
};

export const archive_repeats_media = /** @type {(inputs: Archive_Repeats_MediaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`mediální soubor se v archivu opakuje`)
};

export const archive_undecryptable = /** @type {(inputs: Archive_UndecryptableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`archiv nelze dešifrovat: nesprávná identita nebo nejde o soubor age`)
};

export const archive_unopenable = /** @type {(inputs: Archive_UnopenableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`soubor archivu nelze otevřít`)
};

export const backup_copies_unsafe = /** @type {(inputs: Backup_Copies_UnsafeInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`záloha ${i?.file} je hotová, ale kopie ${i?.count} mediálního souboru může být poškozená nebo chybět. Soubor je uvedený v logu; zkontrolujte disk a volné místo ve složce se zálohami`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`záloha ${i?.file} je hotová, ale kopie ${i?.count} mediálních souborů mohou být poškozené nebo chybět. Soubory jsou uvedené v logu; zkontrolujte disk a volné místo ve složce se zálohami`);
	return /** @type {LocalizedString} */ (`záloha ${i?.file} je hotová, ale kopie ${i?.count} mediálních souborů mohou být poškozené nebo chybět. Soubory jsou uvedené v logu; zkontrolujte disk a volné místo ve složce se zálohami`)
};

export const backup_lock_lost = /** @type {(inputs: Backup_Lock_LostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`spojení s databází se přerušilo, takže mohla začít jiná záloha; zkuste to znovu`)
};

export const backup_mode = /** @type {(inputs: Backup_ModeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`očekává se \`backup run\` nebo \`backup schedule\``)
};

export const backup_no_room = /** @type {(inputs: Backup_No_RoomInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`na tuto zálohu není na disku dost místa: s rezervou potřebuje ${i?.needed} a volných je ${i?.free}. Nic se nezměnilo; uvolněte místo a spusťte ji znovu`)
};

export const backup_running = /** @type {(inputs: Backup_RunningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`ještě běží jiná záloha nebo import; zkuste to znovu, až skončí`)
};

export const backup_time_invalid = /** @type {(inputs: Backup_Time_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`KRONAUT_BACKUP_TIME musí mít tvar HH:MM (24hodinový čas)`)
};

export const bluesky_client_id = /** @type {(inputs: Bluesky_Client_IdInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`bluesky nepoužívá --client-id`)
};

export const bot_token_stdin_lines = /** @type {(inputs: Bot_Token_Stdin_LinesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`na stdin pošlete tajný klíč klienta a token bota, každý na samostatném řádku`)
};

export const client_id_taken = /** @type {(inputs: Client_Id_TakenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`toto client id už na tomto serveru používá vlastní aplikace pracovního prostoru`)
};

export const config_error = /** @type {(inputs: Config_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`chyba v konfiguraci`)
};

export const db_url_invalid = /** @type {(inputs: Db_Url_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`URL databáze není platná adresa postgres://`)
};

export const db_url_password = /** @type {(inputs: Db_Url_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`URL databáze obsahuje poškozené heslo`)
};

export const deletions_after = /** @type {(inputs: Deletions_AfterInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.id}, smaže se po ${i?.date}`)
};

export const deletions_back = /** @type {(inputs: Deletions_BackInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Otevřené, i když záznam o smazáních říká něco jiného:`)
};

export const deletions_back_deleted = /** @type {(inputs: Deletions_Back_DeletedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.id}, smazáno ${i?.date}`)
};

export const deletions_back_requested = /** @type {(inputs: Deletions_Back_RequestedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.id}, o smazání požádáno ${i?.date}`)
};

export const deletions_closed = /** @type {(inputs: Deletions_ClosedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zavřené, ještě nesmazané:`)
};

export const deletions_file_unreadable = /** @type {(inputs: Deletions_File_UnreadableInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`soubor ${i?.path} nelze přečíst`)
};

export const deletions_line_unreadable = /** @type {(inputs: Deletions_Line_UnreadableInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.path}: řádek ${i?.line} nelze přečíst`)
};

export const deletions_log_incomplete = /** @type {(inputs: Deletions_Log_IncompleteInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Záznam o smazáních na tomto serveru nesahá k prvnímu smazání. Starší mohou být jen v kopii u záloh: přidejte --file <složka se zálohami>/${i?.file}`)
};

export const deletions_mode = /** @type {(inputs: Deletions_ModeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`zadejte \`deletions list\``)
};

export const deletions_none = /** @type {(inputs: Deletions_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`nic`)
};

export const deletions_receipts = /** @type {(inputs: Deletions_ReceiptsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Trvale smazané:`)
};

export const deletions_repeat = /** @type {(inputs: Deletions_RepeatInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Po obnově je zopakujte těmito příkazy v tomto pořadí. Dokud nepřidáte --yes, každý jen řekne, co by udělal:`)
};

export const deletions_reviewer = /** @type {(inputs: Deletions_ReviewerInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.address} v ${i?.id}, vymazání ${i?.date}`)
};

export const deletions_reviewer_closed = /** @type {(inputs: Deletions_Reviewer_ClosedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`pracovní prostor je zavřený, takže jen pokud se znovu otevře`)
};

export const deletions_reviewers = /** @type {(inputs: Deletions_ReviewersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vymazaní recenzenti, kteří jsou zpět. Vlastník nebo správce prostoru je znovu vymaže v Nastavení → Odkazy k posouzení:`)
};

export const deletions_since_invalid = /** @type {(inputs: Deletions_Since_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`--since musí být datum ve tvaru 2026-12-31`)
};

export const deletions_unconfirmed = /** @type {(inputs: Deletions_UnconfirmedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`nepotvrzeno, nejdřív ověřte`)
};

export const deletions_undone = /** @type {(inputs: Deletions_UndoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`podle záznamu zrušeno`)
};

export const email_invalid = /** @type {(inputs: Email_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`--email musí být e-mailová adresa`)
};

export const expected_one_archive = /** @type {(inputs: Expected_One_ArchiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`zadejte právě jeden soubor archivu`)
};

export const expected_one_email = /** @type {(inputs: Expected_One_EmailInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`zadejte právě jeden e-mail`)
};

export const expected_one_provider = /** @type {(inputs: Expected_One_ProviderInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`zadejte právě jednu síť`)
};

export const expected_review_args = /** @type {(inputs: Expected_Review_ArgsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`zadejte síť a stav posouzení`)
};

export const factor_cleared = /** @type {(inputs: Factor_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`druhý faktor je zrušený a všechny relace této osoby jsou ukončené; k přihlášení jí teď stačí heslo`)
};

export const factor_guessed = /** @type {(inputs: Factor_GuessedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`někdo hádal kódy této osoby, takže zná její heslo; nic se nezměnilo. Spusťte \`kronaut user reset-password <email>\`, počkejte, až si osoba nastaví nové heslo, a potom spusťte tento příkaz znovu`)
};

export const factor_link_failed = /** @type {(inputs: Factor_Link_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`odkaz k nastavení se nepodařilo vytvořit; spusťte \`kronaut user second-factor-link <email>\``)
};

export const factor_link_hint = /** @type {(inputs: Factor_Link_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`nový si může nastavit tímto odkazem, jednou a do 15 minut; bude potřebovat své heslo`)
};

export const factor_mail_failed = /** @type {(inputs: Factor_Mail_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`e-mail se nepodařilo zařadit k odeslání; řekněte této osobě sami, že její druhý faktor byl zrušen`)
};

export const first_password_mail = /** @type {(inputs: First_Password_MailInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`pokud tento server umí posílat e-maily, tato osoba dostane i vlastní odkaz e-mailem, platný 3 dny; pokud ne, nebo pokud je její adresa v KRONAUT_INSTANCE_ADMINS, pošlete jí tento, funguje jednou a platí 15 minut`)
};

export const identity_empty = /** @type {(inputs: Identity_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`soubor s identitou neobsahuje žádnou identitu age`)
};

export const identity_invalid = /** @type {(inputs: Identity_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`soubor s identitou obsahuje neplatnou identitu age`)
};

export const identity_unreadable = /** @type {(inputs: Identity_UnreadableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`soubor s identitou nelze přečíst`)
};

export const import_done = /** @type {(inputs: Import_DoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`epocha obnovy ${i?.epoch}; zveřejňování je pozastaveno v karanténě po obnově`)
};

export const import_media_skipped = /** @type {(inputs: Import_Media_SkippedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} mediální soubor v záloze chyběl nebo byl poškozený a neobnovil se; jeho název je v záznamu výše`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} mediální soubory v záloze chyběly nebo byly poškozené a neobnovily se; jejich názvy jsou v záznamu výše`);
	return /** @type {LocalizedString} */ (`${i?.count} mediálních souborů v záloze chybělo nebo bylo poškozených a neobnovilo se; jejich názvy jsou v záznamu výše`)
};

export const import_next = /** @type {(inputs: Import_NextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`spusťte \`kronaut migrate\`, nechte vlastníky a administrátory potvrdit v aplikaci API klíče, agenty, trvalá schválení a webhooky, zkontrolujte příspěvky v karanténě a pak spusťte \`kronaut release\``)
};

export const key_active = /** @type {(inputs: Key_ActiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`aktivní klíč nelze smazat; nejprve aktivujte klíč ve stavu next`)
};

export const key_in_use = /** @type {(inputs: Key_In_UseInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`klíč ${i?.kid} ještě podepisuje přístupové údaje připojených kanálů; před smazáním klíče je musíte znovu připojit nebo odpojit`)
};

export const key_not_found = /** @type {(inputs: Key_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`tato aplikace nemá klíč s tímto kid`)
};

export const key_not_next = /** @type {(inputs: Key_Not_NextInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`aktivovat lze jen klíč ve stavu next; tento je ve stavu ${i?.status}`)
};

export const key_recently_retired = /** @type {(inputs: Key_Recently_RetiredInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`klíč ${i?.kid} byl vyřazen před méně než ${i?.count} minutou; připojení kanálů zahájená před výměnou klíče ho mohou ještě potřebovat`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`klíč ${i?.kid} byl vyřazen před méně než ${i?.count} minuty; připojení kanálů zahájená před výměnou klíče ho mohou ještě potřebovat`);
	return /** @type {LocalizedString} */ (`klíč ${i?.kid} byl vyřazen před méně než ${i?.count} minutami; připojení kanálů zahájená před výměnou klíče ho mohou ještě potřebovat`)
};

export const keyring_missing = /** @type {(inputs: Keyring_MissingInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`v sadě klíčů chybí verze KEK ${i?.versions}; před importem nastavte KRONAUT_KEK_<n>`);
	return /** @type {LocalizedString} */ (`v sadě klíčů chybí verze KEK ${i?.versions}; před importem nastavte KRONAUT_KEK_<n> pro každou z nich`)
};

export const locale_invalid = /** @type {(inputs: Locale_InvalidInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.option} musí být jedna z hodnot ${i?.locales}`)
};

export const manifest_invalid_json = /** @type {(inputs: Manifest_Invalid_JsonInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`manifest.json není platný JSON`)
};

export const manifest_too_large = /** @type {(inputs: Manifest_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`manifest.json je příliš velký`)
};

export const manifest_wrong_format = /** @type {(inputs: Manifest_Wrong_FormatInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`manifest.json není manifest formátu ${i?.format}`)
};

export const media_copies_damaged = /** @type {(inputs: Media_Copies_DamagedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} mediální soubor této zálohy z ${i?.total} chybí, je poškozený nebo ho nelze přečíst. Soubory jsou ve složce \`media-copies\` vedle archivu, proto zkopírujte celou složku se zálohami. Chcete-li obnovit data bez tohoto souboru, přidejte --skip-damaged-media`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} mediální soubory této zálohy z ${i?.total} chybí, jsou poškozené nebo je nelze přečíst. Soubory jsou ve složce \`media-copies\` vedle archivu, proto zkopírujte celou složku se zálohami. Chcete-li obnovit data bez těchto souborů, přidejte --skip-damaged-media`);
	return /** @type {LocalizedString} */ (`${i?.count} mediálních souborů této zálohy z ${i?.total} chybí, je poškozených nebo je nelze přečíst. Soubory jsou ve složce \`media-copies\` vedle archivu, proto zkopírujte celou složku se zálohami. Chcete-li obnovit data bez těchto souborů, přidejte --skip-damaged-media`)
};

export const media_copy_failed = /** @type {(inputs: Media_Copy_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`databáze je obnovená a v karanténě (epocha obnovy ${i?.epoch}), ale kopírování médií selhalo: ${i?.reason}`)
};

export const media_key_forget_done = /** @type {(inputs: Media_Key_Forget_DoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`klíče médií ${i?.version} se Kronaut vzdal. Spusťte Kronaut znovu: docker compose up -d --force-recreate app media broker backup. Prohlédne všechny soubory a ty, které se nedají otevřít, označí jako poškozené.`)
};

export const media_key_forget_plan = /** @type {(inputs: Media_Key_Forget_PlanInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`tento příkaz by se navždy vzdal klíče médií ${i?.version}. Každá fotka a každé video, které otevře jen tento klíč, se bude zobrazovat jako poškozené, dokud ho někdo nenahraje znovu; příspěvky, texty a nastavení zůstanou. Pokud to chcete udělat, přidejte --yes.`)
};

export const media_key_not_in_backup = /** @type {(inputs: Media_Key_Not_In_BackupInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`tato záloha neuvádí klíč médií ${i?.version}, proto se nic neobnovilo`)
};

export const media_key_not_lost = /** @type {(inputs: Media_Key_Not_LostInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`klíč médií ${i?.version} je na místě a své soubory otevírá, takže není ztracený; nic se nezměnilo`)
};

export const media_key_server_running = /** @type {(inputs: Media_Key_Server_RunningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut ještě běží, proto se nic nezměnilo. Zastavte všechno kromě databáze: docker compose stop app media broker backup`)
};

export const media_key_unknown = /** @type {(inputs: Media_Key_UnknownInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`tato databáze nezná klíč médií ${i?.version}; nic se nezměnilo`)
};

export const media_key_version_invalid = /** @type {(inputs: Media_Key_Version_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`verze klíče médií je celé číslo od 1`)
};

export const media_keys_lacking = /** @type {(inputs: Media_Keys_LackingInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`klíč médií ${i?.versions} této zálohy ve složce ${i?.dir} chybí nebo je na jeho místě jiný, proto se nic neobnovilo. Vraťte soubor ${i?.versions} ze své kopie tajných údajů. Jen pokud je klíč navždy ztracený a soubory s ním, přidejte --lost-media-key s jeho číslem`);
	return /** @type {LocalizedString} */ (`klíče médií ${i?.versions} této zálohy ve složce ${i?.dir} chybí nebo jsou na jejich místě jiné, proto se nic neobnovilo. Vraťte tyto soubory ze své kopie tajných údajů. Jen pokud je klíč navždy ztracený a soubory s ním, přidejte --lost-media-key s jeho číslem, za každý klíč jednou`)
};

export const media_list_invalid = /** @type {(inputs: Media_List_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`seznam mediálních souborů v archivu je poškozený`)
};

export const media_mode = /** @type {(inputs: Media_ModeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`zadejte \`media forget-key\` nebo \`media open\``)
};

export const media_open_done = /** @type {(inputs: Media_Open_DoneInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} mediální soubor zapsaný do ${i?.out}`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} mediální soubory zapsané do ${i?.out}`);
	return /** @type {LocalizedString} */ (`${i?.count} mediálních souborů zapsaných do ${i?.out}`)
};

export const media_open_failed = /** @type {(inputs: Media_Open_FailedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} mediální soubor se nedal otevřít; jeho název je v záznamu výše. Počet zapsaných souborů: ${i?.files}`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} mediální soubory se nedaly otevřít; jejich názvy jsou v záznamu výše. Počet zapsaných souborů: ${i?.files}`);
	return /** @type {LocalizedString} */ (`${i?.count} mediálních souborů se nedalo otevřít; jejich názvy jsou v záznamu výše. Počet zapsaných souborů: ${i?.files}`)
};

export const media_open_kept = /** @type {(inputs: Media_Open_KeptInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} mediální soubor tam už byl a zůstává, jak je`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} mediální soubory tam už byly a zůstávají, jak jsou`);
	return /** @type {LocalizedString} */ (`${i?.count} mediálních souborů tam už bylo a zůstává, jak je`)
};

export const media_open_none = /** @type {(inputs: Media_Open_NoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`ve složce ${i?.from} se nenašel žádný soubor médií. Zkontrolujte cestu a zda složku může číst uid 65532`)
};

export const never_started = /** @type {(inputs: Never_StartedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`instance se ještě nikdy nespustila; jednou spusťte server a potom exportujte`)
};

export const no_migrations = /** @type {(inputs: No_MigrationsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`databáze nemá žádné migrace`)
};

export const no_schema = /** @type {(inputs: No_SchemaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`databáze neobsahuje schéma Kronautu`)
};

export const option_empty = /** @type {(inputs: Option_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`hodnota ${i?.option} nesmí být prázdná`)
};

export const option_required = /** @type {(inputs: Option_RequiredInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`zadejte ${i?.option}`)
};

export const option_too_long = /** @type {(inputs: Option_Too_LongInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`hodnota ${i?.option} může mít nejvýše ${i?.count} znak`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`hodnota ${i?.option} může mít nejvýše ${i?.count} znaky`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`hodnota ${i?.option} může mít nejvýše ${i?.count} znaku`);
	return /** @type {LocalizedString} */ (`hodnota ${i?.option} může mít nejvýše ${i?.count} znaků`)
};

export const output_exists = /** @type {(inputs: Output_ExistsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`výstupní soubor už existuje`)
};

export const owner_options_required = /** @type {(inputs: Owner_Options_RequiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`zadejte --email, --name i --workspace`)
};

export const partial_exists = /** @type {(inputs: Partial_ExistsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`existuje soubor .partial z předchozího exportu; nejprve ho odstraňte`)
};

export const provider_app_choose = /** @type {(inputs: Provider_App_ChooseInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`tento server má pro ${i?.provider} víc aplikací: ${i?.list}. Uveďte jednu z nich přes --client-id; nic se nezměnilo`)
};

export const provider_app_exists = /** @type {(inputs: Provider_App_ExistsInputs) => LocalizedString} */ (i) => {
	if (i?.provider === "bluesky") return /** @type {LocalizedString} */ (`aplikace pro ${i?.provider} je už zaregistrovaná: ${i?.id}; pokud ji chcete zaregistrovat znovu, nejdřív spusťte provider-app remove ${i?.provider} --client-id ${i?.clientId}`);
	return /** @type {LocalizedString} */ (`aplikace pro ${i?.provider} je už zaregistrovaná: ${i?.id}; tajný klíč vyměníte příkazem provider-app replace-secret ${i?.provider} --client-id ${i?.clientId}, a pokud ji chcete zaregistrovat znovu, nejdřív spusťte provider-app remove ${i?.provider} --client-id ${i?.clientId}`)
};

export const provider_app_in_use = /** @type {(inputs: Provider_App_In_UseInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`k aplikaci ${i?.clientId} pro ${i?.provider} patří kanál, proto ji nelze odebrat; nic se nezměnilo`)
};

export const provider_app_missing = /** @type {(inputs: Provider_App_MissingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`na tomto serveru není zaregistrovaná žádná aktivní aplikace pro ${i?.provider}`)
};

export const provider_app_none = /** @type {(inputs: Provider_App_NoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`taková aplikace pro ${i?.provider} není na tomto serveru zaregistrovaná`)
};

export const provider_app_not_found = /** @type {(inputs: Provider_App_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`žádná aplikace sítě nemá toto id`)
};

export const provider_app_off = /** @type {(inputs: Provider_App_OffInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`aplikace ${i?.clientId} pro ${i?.provider} je vypnutá; pokud ji chcete zaregistrovat znovu, nejdřív spusťte provider-app remove ${i?.provider} --client-id ${i?.clientId}`)
};

export const provider_app_second = /** @type {(inputs: Provider_App_SecondInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`aplikace ${i?.clientId} pro ${i?.provider} je aktivní a se dvěma aktivními aplikacemi by se nikdo nemohl připojit; nic se nezměnilo. Pokud je ${i?.clientId} nesprávná aplikace, nejdřív ji odstraňte. Jinak znovu připojte kanály druhé aplikace; nové připojení použije ${i?.clientId}`)
};

export const provider_unsupported = /** @type {(inputs: Provider_UnsupportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`zaregistrovat lze jen bluesky, discord, discord_bot, facebook, instagram, linkedin, pinterest, threads, tiktok, x_com nebo youtube`)
};

export const provider_without_secret = /** @type {(inputs: Provider_Without_SecretInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`aplikace pro ${i?.provider} nemá tajný klíč, který by šlo vyměnit`)
};

export const release_again = /** @type {(inputs: Release_AgainInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`nechte vlastníky a administrátory potvrdit přístupy, zkontrolujte pozastavené příspěvky a pak znovu spusťte \`kronaut release\``)
};

export const release_marked_copy = /** @type {(inputs: Release_Marked_CopyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`tato databáze patřila jiné instalaci, proto se teď považuje za obnovenou a zatím se nic neuvolnilo`)
};

export const release_needs_migrate = /** @type {(inputs: Release_Needs_MigrateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`databáze je starší než tato verze, proto se nic neuvolnilo. Nejprve spusťte \`kronaut migrate\``)
};

export const restore_check_people = /** @type {(inputs: Restore_Check_PeopleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`všechny relace i odkazy k posouzení jsou ukončené a API klíče, agenti, trvalá schválení a webhooky jsou pozastavené, dokud je vlastník nebo administrátor jednotlivě nepotvrdí v aplikaci. Pošlete klientům nové odkazy. Požádejte lidi, aby si zkontrolovali druhý faktor a změnili heslo, které uniklo po vytvoření této zálohy`)
};

export const restore_deletions = /** @type {(inputs: Restore_DeletionsInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`co bylo smazáno po záloze, je zpět. Po \`kronaut migrate\` a před \`kronaut release\` spusťte \`kronaut deletions list\`, a pokud je datový svazek nový, přidejte --file <složka se zálohami>/${i?.file}. Smazání, které někdo zrušil až po záloze, můžete znovu zrušit do ${i?.date}, i když je zveřejňování pozastavené`)
};

export const restore_needs_migrate = /** @type {(inputs: Restore_Needs_MigrateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`publikování je pozastavené, ale obnovená databáze je starší než tato verze, takže staré relace, odkazy k posouzení, API klíče, agenti nebo webhooky mohou stále fungovat. Spusťte \`kronaut migrate\` a potom znovu \`kronaut restore-complete\``)
};

export const restored_no_state = /** @type {(inputs: Restored_No_StateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`obnovená databáze nemá stav instance`)
};

export const restored_unread = /** @type {(inputs: Restored_UnreadInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`databáze je obnovená a v karanténě, ale nepodařilo se ji přečíst, takže soubory médií chybějí: ${i?.reason}`)
};

export const review_state_invalid = /** @type {(inputs: Review_State_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`stav posouzení musí být unknown, development, in_review, approved nebo limited`)
};

export const secret_stdin_empty = /** @type {(inputs: Secret_Stdin_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`tajný klíč aplikace na stdin je prázdný`)
};

export const secret_stdin_lines = /** @type {(inputs: Secret_Stdin_LinesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`tajný klíč aplikace na stdin musí být na jednom řádku`)
};

export const secret_stdin_tty = /** @type {(inputs: Secret_Stdin_TtyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`pošlete tajný klíč aplikace rourou na stdin`)
};

export const setup_link_has_factor = /** @type {(inputs: Setup_Link_Has_FactorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`tento účet už druhý faktor má; pokud ho osoba ztratila, nejdřív ho zrušte`)
};

export const setup_link_no_password = /** @type {(inputs: Setup_Link_No_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`tento účet ještě nemá heslo; spusťte raději \`kronaut user reset-password <email>\``)
};

export const slug_invalid = /** @type {(inputs: Slug_InvalidInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`--slug musí odpovídat vzoru ${i?.pattern}`)
};

export const slug_underivable = /** @type {(inputs: Slug_UnderivableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`z názvu pracovního prostoru nelze odvodit slug; zadejte --slug`)
};

export const target_db_not_empty = /** @type {(inputs: Target_Db_Not_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`cílová databáze není prázdná`)
};

export const target_media_not_empty = /** @type {(inputs: Target_Media_Not_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`cílová složka médií není prázdná`)
};

export const timezone_invalid = /** @type {(inputs: Timezone_InvalidInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.option} musí být časové pásmo IANA`)
};

export const tool_failed = /** @type {(inputs: Tool_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.tool} selhal`)
};

export const tool_missing = /** @type {(inputs: Tool_MissingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.tool} nebyl v PATH nalezen`)
};

export const tool_stopped_reading = /** @type {(inputs: Tool_Stopped_ReadingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.tool} přestal číst vstup`)
};

export const tool_version = /** @type {(inputs: Tool_VersionInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.tool} musí být PostgreSQL ${i?.major}, nalezená verze je ${i?.found}`)
};

export const tool_version_unknown = /** @type {(inputs: Tool_Version_UnknownInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.tool} musí být PostgreSQL ${i?.major}, verzi se nepodařilo zjistit`)
};

export const unexpected_error = /** @type {(inputs: Unexpected_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`neočekávaná chyba`)
};

export const unknown_command = /** @type {(inputs: Unknown_CommandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`neznámý příkaz`)
};

export const unknown_key_command = /** @type {(inputs: Unknown_Key_CommandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`neznámý podpříkaz příkazu provider-app key`)
};

export const unknown_provider_app_command = /** @type {(inputs: Unknown_Provider_App_CommandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`neznámý podpříkaz příkazu provider-app`)
};

export const unknown_user_command = /** @type {(inputs: Unknown_User_CommandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`neznámý podpříkaz příkazu user`)
};

export const usage_app_secret_stdin = /** @type {(inputs: Usage_App_Secret_StdinInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`tajný klíč aplikace na stdin`)
};

export const usage_bot_token_stdin = /** @type {(inputs: Usage_Bot_Token_StdinInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`tajný klíč klienta a pod ním token bota, každý na vlastním řádku na stdin`)
};

export const usage_client_secret_stdin = /** @type {(inputs: Usage_Client_Secret_StdinInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`tajný klíč klienta na stdin`)
};

export const usage_replace_secret_stdin = /** @type {(inputs: Usage_Replace_Secret_StdinInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`stejné tajné klíče na stdin jako u register`)
};

export const usage_title = /** @type {(inputs: Usage_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`použití:`)
};

export const user_email_taken = /** @type {(inputs: User_Email_TakenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`uživatel s tímto e-mailem už existuje`)
};

export const user_not_found = /** @type {(inputs: User_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`žádný aktivní uživatel nemá tento e-mail`)
};

export const workspace_delete_done = /** @type {(inputs: Workspace_Delete_DoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`pracovní prostor „${i?.name}“ je zavřený a po ${i?.date} se trvale smaže. Do té doby to zrušíte příkazem: kronaut workspace undo-deletion ${i?.id} --yes`)
};

export const workspace_delete_plan = /** @type {(inputs: Workspace_Delete_PlanInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`tento příkaz by pracovní prostor „${i?.name}“ (${i?.id}) hned zavřel a po ${i?.date} trvale smazal. Pokud to chcete udělat, přidejte --yes.`)
};

export const workspace_export_running = /** @type {(inputs: Workspace_Export_RunningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`export tohoto pracovního prostoru se ještě připravuje; zkuste to znovu, až bude hotový`)
};

export const workspace_id_invalid = /** @type {(inputs: Workspace_Id_InvalidInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`ID pracovního prostoru musí být UUID nebo začínat na ${i?.prefix}`)
};

export const workspace_mode = /** @type {(inputs: Workspace_ModeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`zadejte \`workspace delete\` nebo \`workspace undo-deletion\``)
};

export const workspace_no_owner = /** @type {(inputs: Workspace_No_OwnerInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`tento pracovní prostor nemá vlastníka, proto ho už nelze otevřít`)
};

export const workspace_not_closed = /** @type {(inputs: Workspace_Not_ClosedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`žádný zavřený pracovní prostor nemá toto ID`)
};

export const workspace_not_open = /** @type {(inputs: Workspace_Not_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`žádný otevřený pracovní prostor nemá toto ID`)
};

export const workspace_slug_taken = /** @type {(inputs: Workspace_Slug_TakenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`pracovní prostor s tímto slugem už existuje; zadejte jiný --slug`)
};

export const workspace_undo_done = /** @type {(inputs: Workspace_Undo_DoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`pracovní prostor „${i?.name}“ je znovu otevřený. Zrušené příspěvky: ${i?.posts}, z toho nadčasové: ${i?.evergreen}. Zdroje RSS zůstávají pozastavené.`)
};

export const workspace_undo_plan = /** @type {(inputs: Workspace_Undo_PlanInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`tento příkaz by pracovní prostor „${i?.name}“ (${i?.id}) znovu otevřel. Naplánované příspěvky zůstanou zrušené a zdroje RSS pozastavené. Pokud to chcete udělat, přidejte --yes.`)
};

export const workspace_undo_too_late = /** @type {(inputs: Workspace_Undo_Too_LateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`7 dní na zrušení smazání už uplynulo`)
};

export const wrong_argument_count = /** @type {(inputs: Wrong_Argument_CountInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`nesprávný počet argumentů`)
};