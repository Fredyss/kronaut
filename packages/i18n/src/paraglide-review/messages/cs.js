/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{ text: NonNullable<unknown> }} Review_Alt_TextInputs */
/** @typedef {{}} Review_Approval_TitleInputs */
/** @typedef {{}} Review_ApproveInputs */
/** @typedef {{}} Review_Closed_BodyInputs */
/** @typedef {{}} Review_Closed_TitleInputs */
/** @typedef {{}} Review_Code_FailedInputs */
/** @typedef {{}} Review_Code_LabelInputs */
/** @typedef {{}} Review_Code_NoneInputs */
/** @typedef {{}} Review_Code_SentInputs */
/** @typedef {{}} Review_Code_UnavailableInputs */
/** @typedef {{}} Review_Code_WaitInputs */
/** @typedef {{}} Review_Code_WrongInputs */
/** @typedef {{}} Review_Comment_FailedInputs */
/** @typedef {{}} Review_Comment_LabelInputs */
/** @typedef {{}} Review_Comment_MissingInputs */
/** @typedef {{}} Review_Comment_Not_AllowedInputs */
/** @typedef {{}} Review_Comment_Not_In_SetInputs */
/** @typedef {{}} Review_Comment_Parent_GoneInputs */
/** @typedef {{}} Review_Comment_SendingInputs */
/** @typedef {{}} Review_Comment_SubmitInputs */
/** @typedef {{}} Review_Comment_TeamInputs */
/** @typedef {{}} Review_Comment_Too_ManyInputs */
/** @typedef {{}} Review_Comment_VerifiedInputs */
/** @typedef {{}} Review_Comments_EmptyInputs */
/** @typedef {{}} Review_Comments_FailedInputs */
/** @typedef {{}} Review_Comments_MoreInputs */
/** @typedef {{}} Review_Comments_TitleInputs */
/** @typedef {{}} Review_Creator_RequestedInputs */
/** @typedef {{}} Review_Creator_VotedInputs */
/** @typedef {{}} Review_Decide_ClosedInputs */
/** @typedef {{}} Review_Decide_Code_ExpiredInputs */
/** @typedef {{}} Review_Decide_ConsentInputs */
/** @typedef {{}} Review_Decide_FailedInputs */
/** @typedef {{}} Review_Decide_LockedInputs */
/** @typedef {{}} Review_Decide_RefusedInputs */
/** @typedef {{}} Review_Decided_ApproveInputs */
/** @typedef {{}} Review_Decided_RejectInputs */
/** @typedef {{}} Review_Decided_Request_ChangesInputs */
/** @typedef {{}} Review_DecidingInputs */
/** @typedef {{ time: NonNullable<unknown> }} Review_DelayInputs */
/** @typedef {{}} Review_EmptyInputs */
/** @typedef {{}} Review_First_CommentInputs */
/** @typedef {{ name: NonNullable<unknown>, date: NonNullable<unknown> }} Review_GreetingInputs */
/** @typedef {{}} Review_Image_UnavailableInputs */
/** @typedef {{ date: NonNullable<unknown> }} Review_IntroInputs */
/** @typedef {{}} Review_LanguageInputs */
/** @typedef {{}} Review_Load_FailedInputs */
/** @typedef {{}} Review_LockedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Review_May_MoveInputs */
/** @typedef {{}} Review_Needs_ConsentInputs */
/** @typedef {{}} Review_No_TextInputs */
/** @typedef {{}} Review_No_Time_BoundInputs */
/** @typedef {{}} Review_Note_TitleInputs */
/** @typedef {{}} Review_Open_FailedInputs */
/** @typedef {{}} Review_OpeningInputs */
/** @typedef {{}} Review_Outside_ApprovalInputs */
/** @typedef {{}} Review_Policy_OffInputs */
/** @typedef {{ count: NonNullable<unknown> }} Review_Post_CountInputs */
/** @typedef {{}} Review_Refresh_FailedInputs */
/** @typedef {{}} Review_RejectInputs */
/** @typedef {{}} Review_ReplyInputs */
/** @typedef {{}} Review_Request_ChangesInputs */
/** @typedef {{}} Review_RetryInputs */
/** @typedef {{ time: NonNullable<unknown>, zone: NonNullable<unknown> }} Review_ScheduledInputs */
/** @typedef {{}} Review_Send_CodeInputs */
/** @typedef {{}} Review_Sending_CodeInputs */
/** @typedef {{}} Review_TitleInputs */
/** @typedef {{}} Review_UnscheduledInputs */
/** @typedef {{}} Review_Unseen_SettingsInputs */
/** @typedef {{ time: NonNullable<unknown> }} Review_Verified_UntilInputs */
/** @typedef {{}} Review_VerifyInputs */
/** @typedef {{}} Review_Verify_BodyInputs */
/** @typedef {{}} Review_Verify_TitleInputs */
/** @typedef {{}} Review_Verify_To_DecideInputs */
/** @typedef {{}} Review_VerifyingInputs */
/** @typedef {{}} Review_VideoInputs */
/** @typedef {{}} Review_Video_UnavailableInputs */
import * as __paraglideRegistry from "../registry.js"


export const review_alt_text = /** @type {(inputs: Review_Alt_TextInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Text pro lidi, kteří obsah nevidí: ${i?.text}`)
};

export const review_approval_title = /** @type {(inputs: Review_Approval_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schválení`)
};

export const review_approve = /** @type {(inputs: Review_ApproveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schválit`)
};

export const review_closed_body = /** @type {(inputs: Review_Closed_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Otevřete odkaz ze zprávy ještě jednou. Pokud to nepomůže, možná vypršela jeho platnost nebo byl zrušen, proto požádejte toho, kdo vám ho poslal, o nový.`)
};

export const review_closed_title = /** @type {(inputs: Review_Closed_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento odkaz k posouzení nefunguje`)
};

export const review_code_failed = /** @type {(inputs: Review_Code_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nepovedlo se. Zkuste to znovu.`)
};

export const review_code_label = /** @type {(inputs: Review_Code_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kód z e-mailu`)
};

export const review_code_none = /** @type {(inputs: Review_Code_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Platnost kódu vypršela nebo byl poslán na jiné zařízení. Požádejte o nový.`)
};

export const review_code_sent = /** @type {(inputs: Review_Code_SentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poslali jsme vám kód. Platí 10 minut.`)
};

export const review_code_unavailable = /** @type {(inputs: Review_Code_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kód se nepodařilo poslat. Zkuste to později.`)
};

export const review_code_wait = /** @type {(inputs: Review_Code_WaitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kód jsme právě poslali. Další si můžete vyžádat za minutu.`)
};

export const review_code_wrong = /** @type {(inputs: Review_Code_WrongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kód není správný. Po pěti chybných kódech už přes tento odkaz nepůjde schvalovat ani zamítat.`)
};

export const review_comment_failed = /** @type {(inputs: Review_Comment_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentář se neodeslal. Zkuste to znovu.`)
};

export const review_comment_label = /** @type {(inputs: Review_Comment_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přidat komentář`)
};

export const review_comment_missing = /** @type {(inputs: Review_Comment_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento příspěvek už neexistuje, proto se komentář neodeslal.`)
};

export const review_comment_not_allowed = /** @type {(inputs: Review_Comment_Not_AllowedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento odkaz komentování nepovoluje.`)
};

export const review_comment_not_in_set = /** @type {(inputs: Review_Comment_Not_In_SetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento příspěvek už není součástí odkazu, takže ho nelze komentovat.`)
};

export const review_comment_parent_gone = /** @type {(inputs: Review_Comment_Parent_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentář, na který odpovídáte, byl smazán, proto se odpověď neodeslala.`)
};

export const review_comment_sending = /** @type {(inputs: Review_Comment_SendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odesíláme…`)
};

export const review_comment_submit = /** @type {(inputs: Review_Comment_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odeslat komentář`)
};

export const review_comment_team = /** @type {(inputs: Review_Comment_TeamInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tým`)
};

export const review_comment_too_many = /** @type {(inputs: Review_Comment_Too_ManyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přes tento odkaz přišlo příliš mnoho komentářů. Zkuste to později.`)
};

export const review_comment_verified = /** @type {(inputs: Review_Comment_VerifiedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`E-mail potvrzen`)
};

export const review_comments_empty = /** @type {(inputs: Review_Comments_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatím bez komentářů.`)
};

export const review_comments_failed = /** @type {(inputs: Review_Comments_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentáře se nepodařilo načíst.`)
};

export const review_comments_more = /** @type {(inputs: Review_Comments_MoreInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobrazit další komentáře`)
};

export const review_comments_title = /** @type {(inputs: Review_Comments_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentáře`)
};

export const review_creator_requested = /** @type {(inputs: Review_Creator_RequestedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše schválení by se tu nepočítalo: o schválení požádal ten, kdo vám poslal tento odkaz, nebo jeho agent. Schválit ho musí někdo jiný z týmu. Pořád můžete požádat o úpravy nebo příspěvek zamítnout.`)
};

export const review_creator_voted = /** @type {(inputs: Review_Creator_VotedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše schválení nepřidá další hlas: ten, kdo vám poslal tento odkaz, už příspěvek schválil.`)
};

export const review_decide_closed = /** @type {(inputs: Review_Decide_ClosedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tato žádost je už uzavřená nebo rozhodnutá.`)
};

export const review_decide_code_expired = /** @type {(inputs: Review_Decide_Code_ExpiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Platnost potvrzení e-mailu vypršela. Potvrďte e-mail znovu a pak rozhodněte.`)
};

export const review_decide_consent = /** @type {(inputs: Review_Decide_ConsentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento příspěvek tu nelze schválit: nastavení musí v aplikaci potvrdit člen týmu. Můžete ale požádat o úpravy nebo komentovat.`)
};

export const review_decide_failed = /** @type {(inputs: Review_Decide_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše rozhodnutí se neuložilo. Zkuste to znovu.`)
};

export const review_decide_locked = /** @type {(inputs: Review_Decide_LockedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přes tento odkaz už nelze schvalovat ani zamítat.`)
};

export const review_decide_refused = /** @type {(inputs: Review_Decide_RefusedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše rozhodnutí se neuložilo: přes tento odkaz už o této žádosti nelze rozhodnout.`)
};

export const review_decided_approve = /** @type {(inputs: Review_Decided_ApproveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento příspěvek jste schválili.`)
};

export const review_decided_reject = /** @type {(inputs: Review_Decided_RejectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento příspěvek jste zamítli.`)
};

export const review_decided_request_changes = /** @type {(inputs: Review_Decided_Request_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`U tohoto příspěvku jste požádali o úpravy.`)
};

export const review_deciding = /** @type {(inputs: Review_DecidingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ukládáme…`)
};

export const review_delay = /** @type {(inputs: Review_DelayInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.time} po předchozí části`)
};

export const review_empty = /** @type {(inputs: Review_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V tomto odkazu už nezbývají žádné příspěvky k posouzení.`)
};

export const review_first_comment = /** @type {(inputs: Review_First_CommentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`První komentář`)
};

export const review_greeting = /** @type {(inputs: Review_GreetingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Dobrý den, ${i?.name}, tyto příspěvky s vámi sdílíme do ${i?.date}.`)
};

export const review_image_unavailable = /** @type {(inputs: Review_Image_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento obrázek tu nelze zobrazit.`)
};

export const review_intro = /** @type {(inputs: Review_IntroInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Tyto příspěvky s vámi sdílíme do ${i?.date}.`)
};

export const review_language = /** @type {(inputs: Review_LanguageInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jazyk`)
};

export const review_load_failed = /** @type {(inputs: Review_Load_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvky se nepodařilo načíst.`)
};

export const review_locked = /** @type {(inputs: Review_LockedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příliš mnoho chybných kódů: přes tento odkaz už nelze schvalovat ani zamítat. Číst a komentovat můžete dál.`)
};

export const review_may_move = /** @type {(inputs: Review_May_MoveInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Tým ho může bez dalšího schválení posunout nejvýše o ${i?.count} minutu.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Tým ho může bez dalšího schválení posunout nejvýše o ${i?.count} minuty.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Tým ho může bez dalšího schválení posunout nejvýše o ${i?.count} minuty.`);
	return /** @type {LocalizedString} */ (`Tým ho může bez dalšího schválení posunout nejvýše o ${i?.count} minut.`)
};

export const review_needs_consent = /** @type {(inputs: Review_Needs_ConsentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento příspěvek míří do sítě, kde musí nastavení potvrdit člen týmu v aplikaci, takže ho tu nelze schválit. Komentovat ho ale můžete.`)
};

export const review_no_text = /** @type {(inputs: Review_No_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bez textu`)
};

export const review_no_time_bound = /** @type {(inputs: Review_No_Time_BoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tato žádost neurčuje čas zveřejnění. Tým ho vybere až po schválení.`)
};

export const review_note_title = /** @type {(inputs: Review_Note_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poznámka od žadatele`)
};

export const review_open_failed = /** @type {(inputs: Review_Open_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz se teď nepodařilo otevřít. Zkontrolujte připojení a zkuste to znovu.`)
};

export const review_opening = /** @type {(inputs: Review_OpeningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Otevíráme váš odkaz k posouzení…`)
};

export const review_outside_approval = /** @type {(inputs: Review_Outside_ApprovalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento kanál není součástí tohoto schválení.`)
};

export const review_policy_off = /** @type {(inputs: Review_Policy_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento příspěvek přes tento odkaz nelze schválit ani zamítnout. Obraťte se na toho, kdo vám ho poslal.`)
};

export const review_post_count = /** @type {(inputs: Review_Post_CountInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} příspěvek`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} příspěvky`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} příspěvku`);
	return /** @type {LocalizedString} */ (`${i?.count} příspěvků`)
};

export const review_refresh_failed = /** @type {(inputs: Review_Refresh_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stránku se nepodařilo obnovit, takže nemusí být aktuální.`)
};

export const review_reject = /** @type {(inputs: Review_RejectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zamítnout`)
};

export const review_reply = /** @type {(inputs: Review_ReplyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odpověď`)
};

export const review_request_changes = /** @type {(inputs: Review_Request_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Požádat o úpravy`)
};

export const review_retry = /** @type {(inputs: Review_RetryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zkusit znovu`)
};

export const review_scheduled = /** @type {(inputs: Review_ScheduledInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Naplánováno na ${i?.time}, ${i?.zone}`)
};

export const review_send_code = /** @type {(inputs: Review_Send_CodeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poslat kód e-mailem`)
};

export const review_sending_code = /** @type {(inputs: Review_Sending_CodeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Posíláme…`)
};

export const review_title = /** @type {(inputs: Review_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvky k posouzení`)
};

export const review_unscheduled = /** @type {(inputs: Review_UnscheduledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatím nenaplánováno`)
};

export const review_unseen_settings = /** @type {(inputs: Review_Unseen_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schválení se vztahuje i na nastavení sítě, například název, která tato stránka nezobrazuje. Zeptejte se na ně toho, kdo vám poslal tento odkaz.`)
};

export const review_verified_until = /** @type {(inputs: Review_Verified_UntilInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Potvrzeno. Schvalovat a zamítat můžete do ${i?.time}.`)
};

export const review_verify = /** @type {(inputs: Review_VerifyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Potvrdit`)
};

export const review_verify_body = /** @type {(inputs: Review_Verify_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Před schválením nebo zamítnutím vám pošleme 6místný kód na adresu, na kterou přišel tento odkaz. Jeden kód platí pro rozhodování 12 hodin.`)
};

export const review_verify_title = /** @type {(inputs: Review_Verify_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Potvrďte, že jste to vy`)
};

export const review_verify_to_decide = /** @type {(inputs: Review_Verify_To_DecideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Chcete-li schválit nebo zamítnout, nejdřív výše potvrďte svůj e-mail.`)
};

export const review_verifying = /** @type {(inputs: Review_VerifyingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ověřujeme…`)
};

export const review_video = /** @type {(inputs: Review_VideoInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video`)
};

export const review_video_unavailable = /** @type {(inputs: Review_Video_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Toto video tu nelze přehrát.`)
};