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
import * as __paraglideRegistry from "../registry.js"


export const workspace_closed_canceled = /** @type {(inputs: Workspace_Closed_CanceledInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Zrušil se ${i?.count} příspěvek. Můžete ho vrátit mezi koncepty a znovu naplánovat.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Zrušily se ${i?.count} příspěvky. Můžete je vrátit mezi koncepty a znovu naplánovat.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Zrušilo se ${i?.count} příspěvku. Můžete je vrátit mezi koncepty a znovu naplánovat.`);
	return /** @type {LocalizedString} */ (`Zrušilo se ${i?.count} příspěvků. Můžete je vrátit mezi koncepty a znovu naplánovat.`)
};

export const workspace_closed_evergreen = /** @type {(inputs: Workspace_Closed_EvergreenInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Z toho ${i?.count} je nadčasový. Na daném kanálu se nezopakuje, dokud nebude zpátky mezi koncepty.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Z toho ${i?.count} jsou nadčasové. Na daných kanálech se nezopakují, dokud nebudou zpátky mezi koncepty.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Z toho ${i?.count} je nadčasových. Na daných kanálech se nezopakují, dokud nebudou zpátky mezi koncepty.`);
	return /** @type {LocalizedString} */ (`Z toho ${i?.count} je nadčasových. Na daných kanálech se nezopakují, dokud nebudou zpátky mezi koncepty.`)
};

export const workspace_closed_keep = /** @type {(inputs: Workspace_Closed_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nechat zavřený`)
};

export const workspace_closed_not_found = /** @type {(inputs: Workspace_Closed_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento prostor odsud znovu otevřít nejde.`)
};

export const workspace_closed_password = /** @type {(inputs: Workspace_Closed_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K opětovnému otevření prostoru je potřeba zadat heslo.`)
};

export const workspace_closed_title = /** @type {(inputs: Workspace_Closed_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zavřené pracovní prostory`)
};

export const workspace_closed_too_late = /** @type {(inputs: Workspace_Closed_Too_LateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uplynulo 7 dní, tento prostor už znovu otevřít nejde.`)
};

export const workspace_closed_undo = /** @type {(inputs: Workspace_Closed_UndoInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušit smazání`)
};

export const workspace_closed_undo_body = /** @type {(inputs: Workspace_Closed_Undo_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Členové, API klíče a odkazy k posouzení budou zase fungovat. Příspěvky, které byly naplánované, zůstanou zrušené a zdroje RSS pozastavené, dokud je neobnovíte.`)
};

export const workspace_closed_undo_confirm = /** @type {(inputs: Workspace_Closed_Undo_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Znovu otevřít`)
};

export const workspace_closed_undo_title = /** @type {(inputs: Workspace_Closed_Undo_TitleInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Znovu otevřít ${i?.name}?`)
};

export const workspace_closed_undone = /** @type {(inputs: Workspace_Closed_UndoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Prostor ${i?.name} je znovu otevřený.`)
};

export const workspace_closed_until = /** @type {(inputs: Workspace_Closed_UntilInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Smaže se po ${i?.when}`)
};

export const workspace_data_asked = /** @type {(inputs: Workspace_Data_AskedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vyžádal ho někdo, kdo už není členem, ${i?.when}`)
};

export const workspace_data_asked_by = /** @type {(inputs: Workspace_Data_Asked_ByInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vyžádal(a): ${i?.who}, ${i?.when}`)
};

export const workspace_data_being_made = /** @type {(inputs: Workspace_Data_Being_MadeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Připravuje se`)
};

export const workspace_data_conflict = /** @type {(inputs: Workspace_Data_ConflictInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Export se už připravuje.`)
};

export const workspace_data_contents = /** @type {(inputs: Workspace_Data_ContentsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Export je jeden soubor zip s příspěvky, kanály, schváleními, komentáři, statistikami a záznamem auditu tohoto pracovního prostoru a s jeho mediálními soubory. Nejsou v něm hesla, klíče ani přihlášení ke kanálům.`)
};

export const workspace_data_delete = /** @type {(inputs: Workspace_Data_DeleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Smazat hned`)
};

export const workspace_data_delete_body = /** @type {(inputs: Workspace_Data_Delete_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Soubor se hned smaže. Nový export můžete vytvořit kdykoli.`)
};

export const workspace_data_delete_title = /** @type {(inputs: Workspace_Data_Delete_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Smazat tento export?`)
};

export const workspace_data_deleted = /** @type {(inputs: Workspace_Data_DeletedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Export je smazaný`)
};

export const workspace_data_download = /** @type {(inputs: Workspace_Data_DownloadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stáhnout`)
};

export const workspace_data_expired = /** @type {(inputs: Workspace_Data_ExpiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vypršel`)
};

export const workspace_data_export = /** @type {(inputs: Workspace_Data_ExportInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Export`)
};

export const workspace_data_failed = /** @type {(inputs: Workspace_Data_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nepodařil se`)
};

export const workspace_data_failed_internal = /** @type {(inputs: Workspace_Data_Failed_InternalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Při přípravě se něco pokazilo.`)
};

export const workspace_data_failed_no_space = /** @type {(inputs: Workspace_Data_Failed_No_SpaceInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Server na něj nemá dost místa. Správce serveru musí nejdřív nějaké uvolnit.`)
};

export const workspace_data_failed_timed_out = /** @type {(inputs: Workspace_Data_Failed_Timed_OutInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Trvalo to příliš dlouho.`)
};

export const workspace_data_gone = /** @type {(inputs: Workspace_Data_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento export už není k dispozici.`)
};

export const workspace_data_intro = /** @type {(inputs: Workspace_Data_IntroInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stáhněte si kopii všeho, co je v tomto pracovním prostoru, nebo ho smažte.`)
};

export const workspace_data_keep = /** @type {(inputs: Workspace_Data_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ponechat`)
};

export const workspace_data_list = /** @type {(inputs: Workspace_Data_ListInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Exporty za posledních 30 dní`)
};

export const workspace_data_make = /** @type {(inputs: Workspace_Data_MakeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vytvořit export`)
};

export const workspace_data_owners_only = /** @type {(inputs: Workspace_Data_Owners_OnlyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Exporty mohou vytvářet a stahovat jen vlastníci.`)
};

export const workspace_data_password = /** @type {(inputs: Workspace_Data_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Export obsahuje všechno z pracovního prostoru, proto je k němu potřeba zadat heslo.`)
};

export const workspace_data_personal = /** @type {(inputs: Workspace_Data_PersonalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obsahuje ale osobní údaje, například jména a e-mailové adresy členů a recenzentů. Uložte ho na bezpečné místo.`)
};

export const workspace_data_ready = /** @type {(inputs: Workspace_Data_ReadyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hotový`)
};

export const workspace_data_retry = /** @type {(inputs: Workspace_Data_RetryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zkusit znovu`)
};

export const workspace_data_rules = /** @type {(inputs: Workspace_Data_RulesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Až bude hotový, každý vlastník dostane e-mail, pokud ho tento server umí poslat. Soubor se smaže po 3 dnech nebo hned, jak bude hotový novější export.`)
};

export const workspace_data_started = /** @type {(inputs: Workspace_Data_StartedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Export se připravuje`)
};

export const workspace_data_title = /** @type {(inputs: Workspace_Data_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Data pracovního prostoru`)
};

export const workspace_data_too_many = /** @type {(inputs: Workspace_Data_Too_ManyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V tomto prostoru dnes vzniklo příliš mnoho exportů. Zkuste to znovu zítra.`)
};

export const workspace_data_until = /** @type {(inputs: Workspace_Data_UntilInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.size}, k dispozici do ${i?.when}`)
};

export const workspace_deletion_days = /** @type {(inputs: Workspace_Deletion_DaysInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kterýkoli vlastník může smazání 7 dní zrušit v nastavení svého účtu. Každý vlastník dostane e-mail, pokud ho tento server umí poslat.`)
};

export const workspace_deletion_dialog = /** @type {(inputs: Workspace_Deletion_DialogInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Smazat ${i?.name}?`)
};

export const workspace_deletion_done = /** @type {(inputs: Workspace_Deletion_DoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Prostor ${i?.name} je zavřený. Smaže se po ${i?.when}.`)
};

export const workspace_deletion_export = /** @type {(inputs: Workspace_Deletion_ExportInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Chcete si nechat kopii? Nejdřív vytvořte export.`)
};

export const workspace_deletion_exporting = /** @type {(inputs: Workspace_Deletion_ExportingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Export se ještě připravuje. Počkejte, až bude hotový, a potom prostor smažte.`)
};

export const workspace_deletion_gone = /** @type {(inputs: Workspace_Deletion_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Potom se příspěvky, média, statistiky, kanály i záznam auditu trvale smažou. V zálohách serveru zůstanou, dokud je nenahradí novější.`)
};

export const workspace_deletion_intro = /** @type {(inputs: Workspace_Deletion_IntroInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Prostor už nikdo neotevře a nic dalšího se z něj nezveřejní. Na zrušení smazání máte 7 dní.`)
};

export const workspace_deletion_name = /** @type {(inputs: Workspace_Deletion_NameInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Pro potvrzení napište název prostoru: ${i?.name}`)
};

export const workspace_deletion_now = /** @type {(inputs: Workspace_Deletion_NowInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nikdo se už dovnitř nedostane: ani členové, API klíče, agenti nebo odkazy k posouzení.`)
};

export const workspace_deletion_open = /** @type {(inputs: Workspace_Deletion_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Smazat prostor`)
};

export const workspace_deletion_password = /** @type {(inputs: Workspace_Deletion_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ke smazání pracovního prostoru je potřeba zadat heslo.`)
};

export const workspace_deletion_posts = /** @type {(inputs: Workspace_Deletion_PostsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Naplánované příspěvky se zruší. Příspěvek, který se právě odesílá, se ještě může zveřejnit. Příspěvky, které už na sítích jsou, tam zůstanou.`)
};

export const workspace_deletion_title = /** @type {(inputs: Workspace_Deletion_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Smazání pracovního prostoru`)
};

export const workspace_deletion_wrong_name = /** @type {(inputs: Workspace_Deletion_Wrong_NameInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Takhle se tento prostor nejmenuje.`)
};