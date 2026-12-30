/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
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


export const workspace_data_addresses = /** @type {(inputs: Workspace_Data_AddressesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Adresy webhookov a zdrojov RSS sú v ňom tak, ako ich niekto zadal. Takáto adresa môže obsahovať token.`)
};

export const workspace_data_asked = /** @type {(inputs: Workspace_Data_AskedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vyžiadal ho niekto, kto už nie je členom, ${i?.when}`)
};

export const workspace_data_asked_by = /** @type {(inputs: Workspace_Data_Asked_ByInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vyžiadal(a): ${i?.who}, ${i?.when}`)
};

export const workspace_data_being_made = /** @type {(inputs: Workspace_Data_Being_MadeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pripravuje sa`)
};

export const workspace_data_conflict = /** @type {(inputs: Workspace_Data_ConflictInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Export sa už pripravuje.`)
};

export const workspace_data_contents = /** @type {(inputs: Workspace_Data_ContentsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Export je jeden súbor zip s príspevkami, kanálmi, schváleniami, komentármi, štatistikami a záznamom auditu tohto pracovného priestoru a s jeho mediálnymi súbormi. Nie sú v ňom heslá, kľúče ani prihlásenia ku kanálom.`)
};

export const workspace_data_delete = /** @type {(inputs: Workspace_Data_DeleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odstrániť hneď`)
};

export const workspace_data_delete_body = /** @type {(inputs: Workspace_Data_Delete_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Súbor sa hneď odstráni. Nový export môžete vytvoriť kedykoľvek.`)
};

export const workspace_data_delete_title = /** @type {(inputs: Workspace_Data_Delete_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odstrániť tento export?`)
};

export const workspace_data_deleted = /** @type {(inputs: Workspace_Data_DeletedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Export je odstránený`)
};

export const workspace_data_download = /** @type {(inputs: Workspace_Data_DownloadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stiahnuť`)
};

export const workspace_data_expired = /** @type {(inputs: Workspace_Data_ExpiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vypršal`)
};

export const workspace_data_export = /** @type {(inputs: Workspace_Data_ExportInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Export`)
};

export const workspace_data_failed = /** @type {(inputs: Workspace_Data_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nepodaril sa`)
};

export const workspace_data_failed_internal = /** @type {(inputs: Workspace_Data_Failed_InternalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pri príprave sa niečo pokazilo.`)
};

export const workspace_data_failed_no_space = /** @type {(inputs: Workspace_Data_Failed_No_SpaceInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Server naň nemá dosť miesta. Správca servera musí najprv nejaké uvoľniť.`)
};

export const workspace_data_failed_timed_out = /** @type {(inputs: Workspace_Data_Failed_Timed_OutInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Trvalo to príliš dlho.`)
};

export const workspace_data_gone = /** @type {(inputs: Workspace_Data_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento export už nie je k dispozícii.`)
};

export const workspace_data_intro = /** @type {(inputs: Workspace_Data_IntroInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stiahnite si kópiu všetkého, čo je v tomto pracovnom priestore, alebo ho odstráňte.`)
};

export const workspace_data_keep = /** @type {(inputs: Workspace_Data_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ponechať`)
};

export const workspace_data_list = /** @type {(inputs: Workspace_Data_ListInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Exporty za posledných 30 dní`)
};

export const workspace_data_make = /** @type {(inputs: Workspace_Data_MakeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vytvoriť export`)
};

export const workspace_data_owners_only = /** @type {(inputs: Workspace_Data_Owners_OnlyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Exporty môžu vytvárať a sťahovať iba vlastníci.`)
};

export const workspace_data_password = /** @type {(inputs: Workspace_Data_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Export obsahuje všetko z pracovného priestoru, preto naň treba zadať heslo.`)
};

export const workspace_data_personal = /** @type {(inputs: Workspace_Data_PersonalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obsahuje však osobné údaje, napríklad mená a e-mailové adresy členov a recenzentov. Uložte ho na bezpečné miesto.`)
};

export const workspace_data_ready = /** @type {(inputs: Workspace_Data_ReadyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hotový`)
};

export const workspace_data_retry = /** @type {(inputs: Workspace_Data_RetryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skúsiť znova`)
};

export const workspace_data_rules = /** @type {(inputs: Workspace_Data_RulesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Keď bude hotový, každý vlastník dostane e-mail, ak ho tento server vie poslať. Súbor sa odstráni po 3 dňoch, prípadne skôr: keď bude hotový novší export alebo keď treba vymazať údaje, ktoré obsahuje.`)
};

export const workspace_data_started = /** @type {(inputs: Workspace_Data_StartedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Export sa pripravuje`)
};

export const workspace_data_title = /** @type {(inputs: Workspace_Data_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Údaje pracovného priestoru`)
};

export const workspace_data_too_many = /** @type {(inputs: Workspace_Data_Too_ManyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V tomto priestore dnes vzniklo priveľa exportov. Skúste to znova zajtra.`)
};

export const workspace_data_until = /** @type {(inputs: Workspace_Data_UntilInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.size}, k dispozícii do ${i?.when}`)
};

export const workspace_deletion_days = /** @type {(inputs: Workspace_Deletion_DaysInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ktorýkoľvek vlastník môže odstránenie 7 dní zrušiť v nastaveniach svojho účtu. Každý vlastník dostane e-mail, ak ho tento server vie poslať.`)
};

export const workspace_deletion_dialog = /** @type {(inputs: Workspace_Deletion_DialogInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odstrániť ${i?.name}?`)
};

export const workspace_deletion_done = /** @type {(inputs: Workspace_Deletion_DoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Priestor ${i?.name} je zatvorený. Odstráni sa po ${i?.when}.`)
};

export const workspace_deletion_export = /** @type {(inputs: Workspace_Deletion_ExportInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Chcete si nechať kópiu? Najprv vytvorte export.`)
};

export const workspace_deletion_exporting = /** @type {(inputs: Workspace_Deletion_ExportingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Export sa ešte pripravuje. Počkajte, kým bude hotový, a potom priestor odstráňte.`)
};

export const workspace_deletion_gone = /** @type {(inputs: Workspace_Deletion_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Potom sa príspevky, médiá, štatistiky, kanály aj záznam auditu natrvalo odstránia. V zálohách servera zostanú, kým ich nenahradia novšie.`)
};

export const workspace_deletion_intro = /** @type {(inputs: Workspace_Deletion_IntroInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Priestor už nikto neotvorí a nič ďalšie sa z neho nezverejní. Na zrušenie odstránenia máte 7 dní.`)
};

export const workspace_deletion_name = /** @type {(inputs: Workspace_Deletion_NameInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Na potvrdenie napíšte názov priestoru: ${i?.name}`)
};

export const workspace_deletion_now = /** @type {(inputs: Workspace_Deletion_NowInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nikto sa už dnu nedostane: ani členovia, API kľúče, agenti či odkazy na posúdenie.`)
};

export const workspace_deletion_open = /** @type {(inputs: Workspace_Deletion_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odstrániť priestor`)
};

export const workspace_deletion_password = /** @type {(inputs: Workspace_Deletion_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na odstránenie pracovného priestoru treba zadať heslo.`)
};

export const workspace_deletion_posts = /** @type {(inputs: Workspace_Deletion_PostsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Naplánované príspevky sa zrušia. Príspevok, ktorý sa práve odosiela, sa ešte môže zverejniť. Príspevky, ktoré už sú na sieťach, tam zostanú.`)
};

export const workspace_deletion_title = /** @type {(inputs: Workspace_Deletion_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odstránenie pracovného priestoru`)
};

export const workspace_deletion_wrong_name = /** @type {(inputs: Workspace_Deletion_Wrong_NameInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Takto sa tento priestor nevolá.`)
};