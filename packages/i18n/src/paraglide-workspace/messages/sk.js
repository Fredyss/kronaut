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
	return /** @type {LocalizedString} */ (`Stiahnite si kópiu všetkého, čo je v tomto pracovnom priestore.`)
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
	return /** @type {LocalizedString} */ (`Keď bude hotový, každý vlastník dostane e-mail, ak ho tento server vie poslať. Súbor sa odstráni po 3 dňoch alebo hneď, ako bude hotový novší export.`)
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