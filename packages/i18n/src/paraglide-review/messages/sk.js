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
	return /** @type {LocalizedString} */ (`Text pre ľudí, ktorí obsah nevidia: ${i?.text}`)
};

export const review_approval_title = /** @type {(inputs: Review_Approval_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schválenie`)
};

export const review_approve = /** @type {(inputs: Review_ApproveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schváliť`)
};

export const review_closed_body = /** @type {(inputs: Review_Closed_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Otvorte odkaz zo správy ešte raz. Ak to nepomôže, možno mu vypršala platnosť alebo bol zrušený, preto požiadajte toho, kto vám ho poslal, o nový.`)
};

export const review_closed_title = /** @type {(inputs: Review_Closed_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento odkaz na posúdenie nefunguje`)
};

export const review_code_failed = /** @type {(inputs: Review_Code_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nepodarilo sa. Skúste to znova.`)
};

export const review_code_label = /** @type {(inputs: Review_Code_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kód z e-mailu`)
};

export const review_code_none = /** @type {(inputs: Review_Code_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Platnosť kódu vypršala alebo bol poslaný na iné zariadenie. Požiadajte o nový.`)
};

export const review_code_sent = /** @type {(inputs: Review_Code_SentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poslali sme vám kód. Platí 10 minút.`)
};

export const review_code_unavailable = /** @type {(inputs: Review_Code_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kód sa nepodarilo poslať. Skúste to neskôr.`)
};

export const review_code_wait = /** @type {(inputs: Review_Code_WaitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kód sme práve poslali. Ďalší si môžete vyžiadať o minútu.`)
};

export const review_code_wrong = /** @type {(inputs: Review_Code_WrongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kód nie je správny. Po piatich nesprávnych kódoch už cez tento odkaz nebude možné schvaľovať ani zamietať.`)
};

export const review_comment_failed = /** @type {(inputs: Review_Comment_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentár sa neodoslal. Skúste to znova.`)
};

export const review_comment_label = /** @type {(inputs: Review_Comment_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pridať komentár`)
};

export const review_comment_missing = /** @type {(inputs: Review_Comment_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento príspevok už neexistuje, preto sa komentár neodoslal.`)
};

export const review_comment_not_allowed = /** @type {(inputs: Review_Comment_Not_AllowedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento odkaz komentovanie nepovoľuje.`)
};

export const review_comment_not_in_set = /** @type {(inputs: Review_Comment_Not_In_SetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento príspevok už nie je súčasťou odkazu, takže ho nemožno komentovať.`)
};

export const review_comment_parent_gone = /** @type {(inputs: Review_Comment_Parent_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentár, na ktorý odpovedáte, bol odstránený, preto sa odpoveď neodoslala.`)
};

export const review_comment_sending = /** @type {(inputs: Review_Comment_SendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odosielame…`)
};

export const review_comment_submit = /** @type {(inputs: Review_Comment_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odoslať komentár`)
};

export const review_comment_team = /** @type {(inputs: Review_Comment_TeamInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tím`)
};

export const review_comment_too_many = /** @type {(inputs: Review_Comment_Too_ManyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cez tento odkaz prišlo priveľa komentárov. Skúste to neskôr.`)
};

export const review_comment_verified = /** @type {(inputs: Review_Comment_VerifiedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`E-mail potvrdený`)
};

export const review_comments_empty = /** @type {(inputs: Review_Comments_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatiaľ bez komentárov.`)
};

export const review_comments_failed = /** @type {(inputs: Review_Comments_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentáre sa nepodarilo načítať.`)
};

export const review_comments_more = /** @type {(inputs: Review_Comments_MoreInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobraziť ďalšie komentáre`)
};

export const review_comments_title = /** @type {(inputs: Review_Comments_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentáre`)
};

export const review_creator_requested = /** @type {(inputs: Review_Creator_RequestedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše schválenie by sa tu nepočítalo: o schválenie požiadal ten, kto vám poslal tento odkaz, alebo jeho agent. Schváliť ho musí niekto iný z tímu. Stále môžete požiadať o úpravy alebo príspevok zamietnuť.`)
};

export const review_creator_voted = /** @type {(inputs: Review_Creator_VotedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše schválenie nepridá ďalší hlas: ten, kto vám poslal tento odkaz, už príspevok schválil.`)
};

export const review_decide_closed = /** @type {(inputs: Review_Decide_ClosedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Táto žiadosť je už uzavretá alebo rozhodnutá.`)
};

export const review_decide_code_expired = /** @type {(inputs: Review_Decide_Code_ExpiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Platnosť potvrdenia e-mailu vypršala. Potvrďte e-mail znova a potom rozhodnite.`)
};

export const review_decide_consent = /** @type {(inputs: Review_Decide_ConsentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento príspevok tu nemožno schváliť: nastavenia musí v aplikácii potvrdiť člen tímu. Môžete však požiadať o úpravy alebo komentovať.`)
};

export const review_decide_failed = /** @type {(inputs: Review_Decide_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše rozhodnutie sa neuložilo. Skúste to znova.`)
};

export const review_decide_locked = /** @type {(inputs: Review_Decide_LockedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cez tento odkaz už nemožno schvaľovať ani zamietať.`)
};

export const review_decide_refused = /** @type {(inputs: Review_Decide_RefusedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše rozhodnutie sa neuložilo: cez tento odkaz už o tejto žiadosti nemožno rozhodnúť.`)
};

export const review_decided_approve = /** @type {(inputs: Review_Decided_ApproveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento príspevok ste schválili.`)
};

export const review_decided_reject = /** @type {(inputs: Review_Decided_RejectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento príspevok ste zamietli.`)
};

export const review_decided_request_changes = /** @type {(inputs: Review_Decided_Request_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K tomuto príspevku ste požiadali o úpravy.`)
};

export const review_deciding = /** @type {(inputs: Review_DecidingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ukladáme…`)
};

export const review_delay = /** @type {(inputs: Review_DelayInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.time} po predchádzajúcej časti`)
};

export const review_empty = /** @type {(inputs: Review_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V tomto odkaze už nezostali žiadne príspevky na posúdenie.`)
};

export const review_first_comment = /** @type {(inputs: Review_First_CommentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Prvý komentár`)
};

export const review_greeting = /** @type {(inputs: Review_GreetingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Dobrý deň, ${i?.name}, tieto príspevky s vami zdieľame do ${i?.date}.`)
};

export const review_image_unavailable = /** @type {(inputs: Review_Image_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento obrázok sa tu nedá zobraziť.`)
};

export const review_intro = /** @type {(inputs: Review_IntroInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Tieto príspevky s vami zdieľame do ${i?.date}.`)
};

export const review_language = /** @type {(inputs: Review_LanguageInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jazyk`)
};

export const review_load_failed = /** @type {(inputs: Review_Load_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevky sa nepodarilo načítať.`)
};

export const review_locked = /** @type {(inputs: Review_LockedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príliš veľa nesprávnych kódov: cez tento odkaz už nemožno schvaľovať ani zamietať. Čítať a komentovať môžete ďalej.`)
};

export const review_may_move = /** @type {(inputs: Review_May_MoveInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Tím ho môže bez ďalšieho schválenia posunúť najviac o ${i?.count} minútu.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Tím ho môže bez ďalšieho schválenia posunúť najviac o ${i?.count} minúty.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Tím ho môže bez ďalšieho schválenia posunúť najviac o ${i?.count} minúty.`);
	return /** @type {LocalizedString} */ (`Tím ho môže bez ďalšieho schválenia posunúť najviac o ${i?.count} minút.`)
};

export const review_needs_consent = /** @type {(inputs: Review_Needs_ConsentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento príspevok ide do siete, kde musí nastavenia potvrdiť člen tímu v aplikácii, takže ho tu nemožno schváliť. Komentovať ho však môžete.`)
};

export const review_no_text = /** @type {(inputs: Review_No_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bez textu`)
};

export const review_no_time_bound = /** @type {(inputs: Review_No_Time_BoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Táto žiadosť neurčuje čas zverejnenia. Tím ho vyberie až po schválení.`)
};

export const review_note_title = /** @type {(inputs: Review_Note_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poznámka od žiadateľa`)
};

export const review_open_failed = /** @type {(inputs: Review_Open_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz sa teraz nepodarilo otvoriť. Skontrolujte pripojenie a skúste to znova.`)
};

export const review_opening = /** @type {(inputs: Review_OpeningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Otvárame váš odkaz na posúdenie…`)
};

export const review_outside_approval = /** @type {(inputs: Review_Outside_ApprovalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento kanál nie je súčasťou tohto schválenia.`)
};

export const review_policy_off = /** @type {(inputs: Review_Policy_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento príspevok cez tento odkaz nemožno schváliť ani zamietnuť. Obráťte sa na toho, kto vám ho poslal.`)
};

export const review_post_count = /** @type {(inputs: Review_Post_CountInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} príspevok`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} príspevky`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} príspevku`);
	return /** @type {LocalizedString} */ (`${i?.count} príspevkov`)
};

export const review_refresh_failed = /** @type {(inputs: Review_Refresh_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stránku sa nepodarilo obnoviť, takže nemusí byť aktuálna.`)
};

export const review_reject = /** @type {(inputs: Review_RejectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zamietnuť`)
};

export const review_reply = /** @type {(inputs: Review_ReplyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odpoveď`)
};

export const review_request_changes = /** @type {(inputs: Review_Request_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Požiadať o úpravy`)
};

export const review_retry = /** @type {(inputs: Review_RetryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skúsiť znova`)
};

export const review_scheduled = /** @type {(inputs: Review_ScheduledInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Naplánované na ${i?.time}, ${i?.zone}`)
};

export const review_send_code = /** @type {(inputs: Review_Send_CodeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poslať kód e-mailom`)
};

export const review_sending_code = /** @type {(inputs: Review_Sending_CodeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Posielame…`)
};

export const review_title = /** @type {(inputs: Review_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevky na posúdenie`)
};

export const review_unscheduled = /** @type {(inputs: Review_UnscheduledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatiaľ nenaplánované`)
};

export const review_unseen_settings = /** @type {(inputs: Review_Unseen_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schválenie sa vzťahuje aj na nastavenia siete, napríklad názov, ktoré táto stránka nezobrazuje. Opýtajte sa na ne toho, kto vám poslal tento odkaz.`)
};

export const review_verified_until = /** @type {(inputs: Review_Verified_UntilInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Potvrdené. Schvaľovať a zamietať môžete do ${i?.time}.`)
};

export const review_verify = /** @type {(inputs: Review_VerifyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Potvrdiť`)
};

export const review_verify_body = /** @type {(inputs: Review_Verify_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pred schválením alebo zamietnutím vám pošleme 6-miestny kód na adresu, na ktorú prišiel tento odkaz. Jeden kód platí na rozhodovanie 12 hodín.`)
};

export const review_verify_title = /** @type {(inputs: Review_Verify_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Potvrďte, že ste to vy`)
};

export const review_verify_to_decide = /** @type {(inputs: Review_Verify_To_DecideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak chcete schváliť alebo zamietnuť, najprv vyššie potvrďte svoj e-mail.`)
};

export const review_verifying = /** @type {(inputs: Review_VerifyingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Overujeme…`)
};

export const review_video = /** @type {(inputs: Review_VideoInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video`)
};

export const review_video_unavailable = /** @type {(inputs: Review_Video_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Toto video sa tu nedá prehrať.`)
};