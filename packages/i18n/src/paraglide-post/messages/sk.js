/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Approval_ApproveInputs */
/** @typedef {{}} Approval_Changed_AfterInputs */
/** @typedef {{}} Approval_Changes_RequestedInputs */
/** @typedef {{}} Approval_Error_ClosedInputs */
/** @typedef {{}} Approval_Not_ApproverInputs */
/** @typedef {{ approved: NonNullable<unknown>, count: NonNullable<unknown> }} Approval_ProgressInputs */
/** @typedef {{}} Approval_RejectInputs */
/** @typedef {{}} Approval_Request_AgainInputs */
/** @typedef {{}} Approval_Request_ChangesInputs */
/** @typedef {{ when: NonNullable<unknown> }} Approval_Requested_By_KeyInputs */
/** @typedef {{ when: NonNullable<unknown> }} Approval_Requested_By_MemberInputs */
/** @typedef {{ when: NonNullable<unknown> }} Approval_Requested_By_YouInputs */
/** @typedef {{}} Approval_SelfInputs */
/** @typedef {{}} Approval_State_ApprovedInputs */
/** @typedef {{}} Approval_State_OpenInputs */
/** @typedef {{}} Approval_State_RejectedInputs */
/** @typedef {{}} Approval_State_RevokedInputs */
/** @typedef {{}} Approval_State_VoidedInputs */
/** @typedef {{}} Approval_State_WithdrawnInputs */
/** @typedef {{}} Approval_TitleInputs */
/** @typedef {{ count: NonNullable<unknown> }} Approval_ToleranceInputs */
/** @typedef {{}} Approval_Void_ContentInputs */
/** @typedef {{}} Approval_Void_DestinationsInputs */
/** @typedef {{}} Approval_Void_PolicyInputs */
/** @typedef {{}} Approval_Void_Post_DeletedInputs */
/** @typedef {{}} Approval_Void_ScheduleInputs */
/** @typedef {{}} Approval_WithdrawInputs */
/** @typedef {{}} Changes_HintInputs */
/** @typedef {{}} Changes_LabelInputs */
/** @typedef {{}} Changes_Note_FailedInputs */
/** @typedef {{}} Channel_CancelInputs */
/** @typedef {{}} Channel_Cancel_BodyInputs */
/** @typedef {{}} Channel_Cancel_TitleInputs */
/** @typedef {{}} Checks_ConnectedInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Checks_DisconnectedInputs */
/** @typedef {{}} Checks_FailedInputs */
/** @typedef {{ channel: NonNullable<unknown>, issue: NonNullable<unknown> }} Checks_IssueInputs */
/** @typedef {{}} Checks_PassedInputs */
/** @typedef {{}} Checks_TitleInputs */
/** @typedef {{}} Comments_Author_KeyInputs */
/** @typedef {{}} Comments_Author_MemberInputs */
/** @typedef {{ name: NonNullable<unknown> }} Comments_Author_ReviewerInputs */
/** @typedef {{}} Comments_Author_Reviewer_UnnamedInputs */
/** @typedef {{}} Comments_EmptyInputs */
/** @typedef {{}} Comments_FailedInputs */
/** @typedef {{}} Comments_ForbiddenInputs */
/** @typedef {{}} Comments_LabelInputs */
/** @typedef {{}} Comments_MoreInputs */
/** @typedef {{}} Comments_Not_SentInputs */
/** @typedef {{}} Comments_Parent_GoneInputs */
/** @typedef {{}} Comments_Post_GoneInputs */
/** @typedef {{}} Comments_ReplyInputs */
/** @typedef {{}} Comments_Reply_CancelInputs */
/** @typedef {{}} Comments_Reply_LabelInputs */
/** @typedef {{}} Comments_Reply_SubmitInputs */
/** @typedef {{}} Comments_SendingInputs */
/** @typedef {{}} Comments_SubmitInputs */
/** @typedef {{}} Comments_TitleInputs */
/** @typedef {{}} Comments_VerifiedInputs */
/** @typedef {{ parts: NonNullable<unknown> }} Content_BelowInputs */
/** @typedef {{}} Content_EmptyInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Content_LabelInputs */
/** @typedef {{}} Cover_Result_Not_SetInputs */
/** @typedef {{}} Cover_Result_OverInputs */
/** @typedef {{}} Cover_Result_SetInputs */
/** @typedef {{}} Cover_Result_StopInputs */
/** @typedef {{}} Cover_Result_Stop_BodyInputs */
/** @typedef {{}} Cover_Result_Stop_KeepInputs */
/** @typedef {{}} Cover_Result_Stop_TitleInputs */
/** @typedef {{}} Cover_Result_StoppedInputs */
/** @typedef {{}} Cover_Result_Stopped_UnclearInputs */
/** @typedef {{}} Cover_Result_StoppingInputs */
/** @typedef {{}} Cover_Result_TitleInputs */
/** @typedef {{}} Cover_Result_UnclearInputs */
/** @typedef {{ when: NonNullable<unknown> }} Cover_Result_WaitingInputs */
/** @typedef {{}} Cover_Result_Waits_AppInputs */
/** @typedef {{}} Cover_Result_Waits_ChannelInputs */
/** @typedef {{}} Cover_Result_Waits_NetworkInputs */
/** @typedef {{}} Cover_Result_Waits_ProcessingInputs */
/** @typedef {{}} Cover_Result_Waits_QuotaInputs */
/** @typedef {{}} Cover_Result_Waits_UnclearInputs */
/** @typedef {{ text: NonNullable<unknown> }} Decided_ApproveInputs */
/** @typedef {{ text: NonNullable<unknown> }} Decided_ChangesInputs */
/** @typedef {{ count: NonNullable<unknown> }} Decided_MoreInputs */
/** @typedef {{}} Decided_OpenInputs */
/** @typedef {{}} Decided_Pick_TimeInputs */
/** @typedef {{ text: NonNullable<unknown> }} Decided_RejectInputs */
/** @typedef {{}} Decided_SeriesInputs */
/** @typedef {{}} Decided_UnscheduledInputs */
/** @typedef {{}} Decided_WaitsInputs */
/** @typedef {{}} Decision_LabelInputs */
/** @typedef {{}} Decision_RefreshingInputs */
/** @typedef {{}} Evergreen_CopiesInputs */
/** @typedef {{ channel: NonNullable<unknown>, when: NonNullable<unknown> }} Evergreen_CopyInputs */
/** @typedef {{}} Evergreen_LabelInputs */
/** @typedef {{}} Evergreen_Media_ClearedInputs */
/** @typedef {{ reason: NonNullable<unknown> }} Evergreen_ReasonInputs */
/** @typedef {{}} Fact_AudienceInputs */
/** @typedef {{}} Fact_BoardInputs */
/** @typedef {{}} Fact_Channel_DefaultInputs */
/** @typedef {{ seconds: NonNullable<unknown> }} Fact_CoverInputs */
/** @typedef {{}} Fact_KidsInputs */
/** @typedef {{}} Fact_LinkInputs */
/** @typedef {{}} Fact_MissingInputs */
/** @typedef {{}} Fact_Not_KidsInputs */
/** @typedef {{}} Fact_PingInputs */
/** @typedef {{}} Fact_PrivateInputs */
/** @typedef {{}} Fact_PublicInputs */
/** @typedef {{}} Fact_SilentInputs */
/** @typedef {{}} Fact_TitleInputs */
/** @typedef {{}} Fact_UnlistedInputs */
/** @typedef {{}} Fact_VisibilityInputs */
/** @typedef {{}} Fact_Youtube_TagsInputs */
/** @typedef {{ time: NonNullable<unknown> }} Item_DelayInputs */
/** @typedef {{}} Item_First_CommentInputs */
/** @typedef {{ position: NonNullable<unknown> }} Item_ReplyInputs */
/** @typedef {{ text: NonNullable<unknown> }} Media_AltInputs */
/** @typedef {{ name: NonNullable<unknown> }} Media_Download_NamedInputs */
/** @typedef {{ position: NonNullable<unknown> }} Media_FileInputs */
/** @typedef {{ position: NonNullable<unknown> }} Media_ImageInputs */
/** @typedef {{}} Media_No_AltInputs */
/** @typedef {{}} Media_UnavailableInputs */
/** @typedef {{}} Media_UnplayableInputs */
/** @typedef {{ position: NonNullable<unknown> }} Media_VideoInputs */
/** @typedef {{ count: NonNullable<unknown> }} Media_VideosInputs */
/** @typedef {{}} Networks_LabelInputs */
/** @typedef {{}} Networks_OwnInputs */
/** @typedef {{}} Note_From_KeyInputs */
/** @typedef {{}} Note_From_MemberInputs */
/** @typedef {{}} Note_From_YouInputs */
/** @typedef {{}} Post_Copy_LinkInputs */
/** @typedef {{}} Post_CustomizedInputs */
/** @typedef {{}} Post_Link_CopiedInputs */
/** @typedef {{}} Post_Link_Copy_FailedInputs */
/** @typedef {{ when: NonNullable<unknown> }} Post_Published_AtInputs */
/** @typedef {{}} Post_Schedule_AsapInputs */
/** @typedef {{ when: NonNullable<unknown> }} Post_Schedule_AtInputs */
/** @typedef {{ when: NonNullable<unknown>, tz: NonNullable<unknown> }} Post_Schedule_At_TzInputs */
/** @typedef {{}} Post_Schedule_NoneInputs */
/** @typedef {{ kind: NonNullable<unknown> }} Post_Short_Link_FailedInputs */
/** @typedef {{}} Post_Short_Link_PendingInputs */
/** @typedef {{}} Post_Short_Links_TitleInputs */
/** @typedef {{ text: NonNullable<unknown> }} Post_SignatureInputs */
/** @typedef {{}} Queue_All_DoneInputs */
/** @typedef {{}} Queue_EmptyInputs */
/** @typedef {{}} Queue_FailedInputs */
/** @typedef {{}} Queue_TitleInputs */
/** @typedef {{}} Queue_TruncatedInputs */
/** @typedef {{}} Rest_CancelInputs */
/** @typedef {{}} Rest_Cancel_BodyInputs */
/** @typedef {{}} Rest_Cancel_KeepInputs */
/** @typedef {{}} Rest_Cancel_TitleInputs */
/** @typedef {{ when: NonNullable<unknown> }} Rest_NextInputs */
/** @typedef {{ when: NonNullable<unknown>, tz: NonNullable<unknown> }} Series_NextInputs */
/** @typedef {{}} Series_ResumeInputs */
/** @typedef {{ state: NonNullable<unknown> }} Series_StateInputs */
/** @typedef {{}} Series_StopInputs */
/** @typedef {{}} Series_Stop_BodyInputs */
/** @typedef {{ count: NonNullable<unknown>, value: NonNullable<unknown> }} Short_Link_ClicksInputs */
/** @typedef {{}} Short_Link_Clicks_UnreadInputs */
/** @typedef {{}} Video_PauseInputs */
/** @typedef {{}} Video_PlayInputs */
/** @typedef {{}} Video_PositionInputs */
/** @typedef {{}} Video_Sound_OffInputs */
/** @typedef {{}} Video_Sound_OnInputs */
import * as __paraglideRegistry from "../registry.js"


export const approval_approve = /** @type {(inputs: Approval_ApproveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schváliť`)
};

export const approval_changed_after = /** @type {(inputs: Approval_Changed_AfterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok sa po schválení zmenil: požiadajte o schválenie znova.`)
};

export const approval_changes_requested = /** @type {(inputs: Approval_Changes_RequestedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyžiadané úpravy`)
};

export const approval_error_closed = /** @type {(inputs: Approval_Error_ClosedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`O žiadosti už bolo rozhodnuté. Zobrazuje sa aktuálny stav.`)
};

export const approval_not_approver = /** @type {(inputs: Approval_Not_ApproverInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V tomto pracovnom priestore nemôžete rozhodovať o schváleniach.`)
};

export const approval_progress = /** @type {(inputs: Approval_ProgressInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.approved} z ${i?.count} potrebného schválenia`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.approved} z ${i?.count} potrebných schválení`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.approved} z ${i?.count} potrebného schválenia`);
	return /** @type {LocalizedString} */ (`${i?.approved} z ${i?.count} potrebných schválení`)
};

export const approval_reject = /** @type {(inputs: Approval_RejectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zamietnuť`)
};

export const approval_request_again = /** @type {(inputs: Approval_Request_AgainInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Znova požiadať o schválenie`)
};

export const approval_request_changes = /** @type {(inputs: Approval_Request_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyžiadať úpravy`)
};

export const approval_requested_by_key = /** @type {(inputs: Approval_Requested_By_KeyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Žiadosť od API kľúča, ${i?.when}`)
};

export const approval_requested_by_member = /** @type {(inputs: Approval_Requested_By_MemberInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Žiadosť od iného člena, ${i?.when}`)
};

export const approval_requested_by_you = /** @type {(inputs: Approval_Requested_By_YouInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Žiadosť od vás, ${i?.when}`)
};

export const approval_self = /** @type {(inputs: Approval_SelfInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`O vlastnej žiadosti nemôžete rozhodnúť.`)
};

export const approval_state_approved = /** @type {(inputs: Approval_State_ApprovedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schválené`)
};

export const approval_state_open = /** @type {(inputs: Approval_State_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čaká na schválenie`)
};

export const approval_state_rejected = /** @type {(inputs: Approval_State_RejectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zamietnuté`)
};

export const approval_state_revoked = /** @type {(inputs: Approval_State_RevokedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odvolané`)
};

export const approval_state_voided = /** @type {(inputs: Approval_State_VoidedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Už neplatí`)
};

export const approval_state_withdrawn = /** @type {(inputs: Approval_State_WithdrawnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stiahnuté`)
};

export const approval_title = /** @type {(inputs: Approval_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schválenie`)
};

export const approval_tolerance = /** @type {(inputs: Approval_ToleranceInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`± ${i?.count} minúta`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`± ${i?.count} minúty`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`± ${i?.count} minúty`);
	return /** @type {LocalizedString} */ (`± ${i?.count} minút`)
};

export const approval_void_content = /** @type {(inputs: Approval_Void_ContentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obsah sa po žiadosti zmenil.`)
};

export const approval_void_destinations = /** @type {(inputs: Approval_Void_DestinationsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanály sa po žiadosti zmenili.`)
};

export const approval_void_policy = /** @type {(inputs: Approval_Void_PolicyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pravidlá schvaľovania sa zmenili.`)
};

export const approval_void_post_deleted = /** @type {(inputs: Approval_Void_Post_DeletedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok bol odstránený.`)
};

export const approval_void_schedule = /** @type {(inputs: Approval_Void_ScheduleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čas sa po žiadosti zmenil.`)
};

export const approval_withdraw = /** @type {(inputs: Approval_WithdrawInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stiahnuť žiadosť`)
};

export const changes_hint = /** @type {(inputs: Changes_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poznámka sa pridá medzi komentáre k tomuto príspevku. Prečítajú si ju aj ľudia, ktorí majú odkaz na jeho posúdenie.`)
};

export const changes_label = /** @type {(inputs: Changes_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čo treba zmeniť? (nepovinné)`)
};

export const changes_note_failed = /** @type {(inputs: Changes_Note_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poznámka sa neuložila, preto sa o ničom nerozhodlo. Skúste to znova.`)
};

export const channel_cancel = /** @type {(inputs: Channel_CancelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušiť tento kanál`)
};

export const channel_cancel_body = /** @type {(inputs: Channel_Cancel_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na tomto kanáli príspevok nevyjde. Ostatné kanály zostanú, ako sú.`)
};

export const channel_cancel_title = /** @type {(inputs: Channel_Cancel_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušiť tento kanál?`)
};

export const checks_connected = /** @type {(inputs: Checks_ConnectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanály sú pripojené`)
};

export const checks_disconnected = /** @type {(inputs: Checks_DisconnectedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: kanál treba znova pripojiť`)
};

export const checks_failed = /** @type {(inputs: Checks_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obsah sa nepodarilo skontrolovať. Prečítajte si ho pozorne.`)
};

export const checks_issue = /** @type {(inputs: Checks_IssueInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.issue}`)
};

export const checks_passed = /** @type {(inputs: Checks_PassedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text, médiá a nastavenia vyhovujú každej sieti`)
};

export const checks_title = /** @type {(inputs: Checks_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skontrolované`)
};

export const comments_author_key = /** @type {(inputs: Comments_Author_KeyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`API kľúč`)
};

export const comments_author_member = /** @type {(inputs: Comments_Author_MemberInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Člen tímu`)
};

export const comments_author_reviewer = /** @type {(inputs: Comments_Author_ReviewerInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.name} (recenzent)`)
};

export const comments_author_reviewer_unnamed = /** @type {(inputs: Comments_Author_Reviewer_UnnamedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Recenzent`)
};

export const comments_empty = /** @type {(inputs: Comments_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatiaľ bez komentárov.`)
};

export const comments_failed = /** @type {(inputs: Comments_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentáre sa nepodarilo načítať.`)
};

export const comments_forbidden = /** @type {(inputs: Comments_ForbiddenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tu už nemôžete komentovať.`)
};

export const comments_label = /** @type {(inputs: Comments_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pridať komentár`)
};

export const comments_more = /** @type {(inputs: Comments_MoreInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobraziť ďalšie komentáre`)
};

export const comments_not_sent = /** @type {(inputs: Comments_Not_SentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentár sa neodoslal. Skúste to znova.`)
};

export const comments_parent_gone = /** @type {(inputs: Comments_Parent_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentár, na ktorý odpovedáte, bol zmazaný. Pošlite text ako nový komentár.`)
};

export const comments_post_gone = /** @type {(inputs: Comments_Post_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento príspevok bol zmazaný, preto sa komentár neodoslal.`)
};

export const comments_reply = /** @type {(inputs: Comments_ReplyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odpovedať`)
};

export const comments_reply_cancel = /** @type {(inputs: Comments_Reply_CancelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušiť`)
};

export const comments_reply_label = /** @type {(inputs: Comments_Reply_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaša odpoveď`)
};

export const comments_reply_submit = /** @type {(inputs: Comments_Reply_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odoslať odpoveď`)
};

export const comments_sending = /** @type {(inputs: Comments_SendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odosielame…`)
};

export const comments_submit = /** @type {(inputs: Comments_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odoslať komentár`)
};

export const comments_title = /** @type {(inputs: Comments_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentáre`)
};

export const comments_verified = /** @type {(inputs: Comments_VerifiedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`E-mail potvrdený`)
};

export const content_below = /** @type {(inputs: Content_BelowInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Nižšie ešte: ${i?.parts}`)
};

export const content_empty = /** @type {(inputs: Content_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bez textu`)
};

export const content_label = /** @type {(inputs: Content_LabelInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Čo sa uverejní na kanáli ${i?.channel}`)
};

export const cover_result_not_set = /** @type {(inputs: Cover_Result_Not_SetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Titulný obrázok nie je nastavený.`)
};

export const cover_result_over = /** @type {(inputs: Cover_Result_OverInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čas na nastavenie titulného obrázka uplynul. Výsledok ešte nie je zapísaný.`)
};

export const cover_result_set = /** @type {(inputs: Cover_Result_SetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Titulný obrázok je nastavený.`)
};

export const cover_result_stop = /** @type {(inputs: Cover_Result_StopInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Prestať nastavovať titulný obrázok`)
};

export const cover_result_stop_body = /** @type {(inputs: Cover_Result_Stop_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Urobte to, keď ste obrázok v sieti nastavili sami, aby ho Kronaut neprepísal. Video zostane zverejnené. Znova sa to spustiť nedá.`)
};

export const cover_result_stop_keep = /** @type {(inputs: Cover_Result_Stop_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skúšať ďalej`)
};

export const cover_result_stop_title = /** @type {(inputs: Cover_Result_Stop_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Prestať nastavovať titulný obrázok?`)
};

export const cover_result_stopped = /** @type {(inputs: Cover_Result_StoppedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut už titulný obrázok nenastavuje.`)
};

export const cover_result_stopped_unclear = /** @type {(inputs: Cover_Result_Stopped_UnclearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut už titulný obrázok nenastavuje. Jedna odpoveď bola nejasná, takže už môže byť nastavený.`)
};

export const cover_result_stopping = /** @type {(inputs: Cover_Result_StoppingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut skončí po pokuse, ktorý práve prebieha.`)
};

export const cover_result_title = /** @type {(inputs: Cover_Result_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Titulný obrázok`)
};

export const cover_result_unclear = /** @type {(inputs: Cover_Result_UnclearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Titulný obrázok možno chýba. Pozrite sa na video.`)
};

export const cover_result_waiting = /** @type {(inputs: Cover_Result_WaitingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kronaut nastaví titulný obrázok, keď bude video pripravené. Skúša to do ${i?.when}.`)
};

export const cover_result_waits_app = /** @type {(inputs: Cover_Result_Waits_AppInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Posledný pokus: aplikácia siete nefunguje. Môže ju skontrolovať správca.`)
};

export const cover_result_waits_channel = /** @type {(inputs: Cover_Result_Waits_ChannelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Posledný pokus: kanál treba znova pripojiť.`)
};

export const cover_result_waits_network = /** @type {(inputs: Cover_Result_Waits_NetworkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Posledný pokus: sieť obrázok neprevzala.`)
};

export const cover_result_waits_processing = /** @type {(inputs: Cover_Result_Waits_ProcessingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Posledný pokus: sieť video ešte spracúva.`)
};

export const cover_result_waits_quota = /** @type {(inputs: Cover_Result_Waits_QuotaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Posledný pokus: limit siete je vyčerpaný.`)
};

export const cover_result_waits_unclear = /** @type {(inputs: Cover_Result_Waits_UnclearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Posledný pokus: odpoveď bola nejasná, preto Kronaut pošle ten istý obrázok znova.`)
};

export const decided_approve = /** @type {(inputs: Decided_ApproveInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Schválili ste „${i?.text}“.`)
};

export const decided_changes = /** @type {(inputs: Decided_ChangesInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vyžiadali ste úpravy príspevku „${i?.text}“.`)
};

export const decided_more = /** @type {(inputs: Decided_MoreInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Ešte ${i?.count} schválený príspevok nie je naplánovaný`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Ešte ${i?.count} schválené príspevky nie sú naplánované`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Ešte ${i?.count} schváleného príspevku nie je naplánovaného`);
	return /** @type {LocalizedString} */ (`Ešte ${i?.count} schválených príspevkov nie je naplánovaných`)
};

export const decided_open = /** @type {(inputs: Decided_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobraziť`)
};

export const decided_pick_time = /** @type {(inputs: Decided_Pick_TimeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vybrať čas`)
};

export const decided_reject = /** @type {(inputs: Decided_RejectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Zamietli ste „${i?.text}“.`)
};

export const decided_series = /** @type {(inputs: Decided_SeriesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Séria ho naplánuje do niekoľkých minút, ak nie je pozastavená ani zastavená.`)
};

export const decided_unscheduled = /** @type {(inputs: Decided_UnscheduledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok zatiaľ nie je naplánovaný.`)
};

export const decided_waits = /** @type {(inputs: Decided_WaitsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Potrebuje ešte ďalšie schválenie.`)
};

export const decision_label = /** @type {(inputs: Decision_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše rozhodnutie`)
};

export const decision_refreshing = /** @type {(inputs: Decision_RefreshingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok sa zmenil. Načítavame jeho aktuálnu verziu…`)
};

export const evergreen_copies = /** @type {(inputs: Evergreen_CopiesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Posledné kópie`)
};

export const evergreen_copy = /** @type {(inputs: Evergreen_CopyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}, ${i?.when}`)
};

export const evergreen_label = /** @type {(inputs: Evergreen_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nadčasový príspevok`)
};

export const evergreen_media_cleared = /** @type {(inputs: Evergreen_Media_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video tohto príspevku bolo po uverejnení vymazané. Duplikujte príspevok a do kópie pridajte video znova. Ak je to ten istý súbor, vráti sa aj sem.`)
};

export const evergreen_reason = /** @type {(inputs: Evergreen_ReasonInputs) => LocalizedString} */ (i) => {
	if (i?.reason === "owner_lost") return /** @type {LocalizedString} */ (`Vyradený: jeho vlastník už nemôže plánovať príspevky.`);
	return /** @type {LocalizedString} */ (`Vyradený: kópiu sa nepodarilo vytvoriť.`)
};

export const fact_audience = /** @type {(inputs: Fact_AudienceInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Publikum`)
};

export const fact_board = /** @type {(inputs: Fact_BoardInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nástenka`)
};

export const fact_channel_default = /** @type {(inputs: Fact_Channel_DefaultInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Podľa nastavenia kanála`)
};

export const fact_cover = /** @type {(inputs: Fact_CoverInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Titulný obrázok z času ${i?.seconds} s`)
};

export const fact_kids = /** @type {(inputs: Fact_KidsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Určené pre deti`)
};

export const fact_link = /** @type {(inputs: Fact_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz`)
};

export const fact_missing = /** @type {(inputs: Fact_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nenastavené`)
};

export const fact_not_kids = /** @type {(inputs: Fact_Not_KidsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nie je určené pre deti`)
};

export const fact_ping = /** @type {(inputs: Fact_PingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`@everyone a @here upozornia ľudí`)
};

export const fact_private = /** @type {(inputs: Fact_PrivateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Súkromné`)
};

export const fact_public = /** @type {(inputs: Fact_PublicInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Verejné`)
};

export const fact_silent = /** @type {(inputs: Fact_SilentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odošle sa bez upozornení`)
};

export const fact_title = /** @type {(inputs: Fact_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Názov`)
};

export const fact_unlisted = /** @type {(inputs: Fact_UnlistedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nezaradené`)
};

export const fact_visibility = /** @type {(inputs: Fact_VisibilityInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Viditeľnosť`)
};

export const fact_youtube_tags = /** @type {(inputs: Fact_Youtube_TagsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tagy na YouTube`)
};

export const item_delay = /** @type {(inputs: Item_DelayInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.time} po predchádzajúcej časti`)
};

export const item_first_comment = /** @type {(inputs: Item_First_CommentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Prvý komentár`)
};

export const item_reply = /** @type {(inputs: Item_ReplyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odpoveď ${i?.position}`)
};

export const media_alt = /** @type {(inputs: Media_AltInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Alternatívny text: ${i?.text}`)
};

export const media_download_named = /** @type {(inputs: Media_Download_NamedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Stiahnuť: ${i?.name}`)
};

export const media_file = /** @type {(inputs: Media_FileInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Súbor ${i?.position}`)
};

export const media_image = /** @type {(inputs: Media_ImageInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Obrázok ${i?.position}`)
};

export const media_no_alt = /** @type {(inputs: Media_No_AltInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bez alternatívneho textu`)
};

export const media_unavailable = /** @type {(inputs: Media_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento súbor sa nedá zobraziť. Na tento náhľad sa nespoliehajte.`)
};

export const media_unplayable = /** @type {(inputs: Media_UnplayableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Toto video sa tu nedá prehrať. Vidíte len obrázok z neho.`)
};

export const media_video = /** @type {(inputs: Media_VideoInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Video ${i?.position}`)
};

export const media_videos = /** @type {(inputs: Media_VideosInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} video`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} videá`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} videa`);
	return /** @type {LocalizedString} */ (`${i?.count} videí`)
};

export const networks_label = /** @type {(inputs: Networks_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobrazenie ako na`)
};

export const networks_own = /** @type {(inputs: Networks_OwnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`vlastná verzia`)
};

export const note_from_key = /** @type {(inputs: Note_From_KeyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poznámka od agenta`)
};

export const note_from_member = /** @type {(inputs: Note_From_MemberInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poznámka od žiadateľa`)
};

export const note_from_you = /** @type {(inputs: Note_From_YouInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaša poznámka`)
};

export const post_copy_link = /** @type {(inputs: Post_Copy_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kopírovať odkaz`)
};

export const post_customized = /** @type {(inputs: Post_CustomizedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text upravený pre tento kanál`)
};

export const post_link_copied = /** @type {(inputs: Post_Link_CopiedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz je skopírovaný.`)
};

export const post_link_copy_failed = /** @type {(inputs: Post_Link_Copy_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz sa nepodarilo skopírovať.`)
};

export const post_published_at = /** @type {(inputs: Post_Published_AtInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Uverejnené ${i?.when}`)
};

export const post_schedule_asap = /** @type {(inputs: Post_Schedule_AsapInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čo najskôr`)
};

export const post_schedule_at = /** @type {(inputs: Post_Schedule_AtInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Naplánovaný na ${i?.when}`)
};

export const post_schedule_at_tz = /** @type {(inputs: Post_Schedule_At_TzInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Naplánovaný na ${i?.when} (${i?.tz})`)
};

export const post_schedule_none = /** @type {(inputs: Post_Schedule_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nenaplánovaný`)
};

export const post_short_link_failed = /** @type {(inputs: Post_Short_Link_FailedInputs) => LocalizedString} */ (i) => {
	if (i?.kind === "unauthorized") return /** @type {LocalizedString} */ (`Odkaz sa neskrátil: skracovač odmietol kľúč API.`);
	if (i?.kind === "refused") return /** @type {LocalizedString} */ (`Odkaz sa neskrátil: skracovač ho odmietol.`);
	if (i?.kind === "rate_limited") return /** @type {LocalizedString} */ (`Odkaz sa neskrátil: skracovač dostal priveľa požiadaviek.`);
	if (i?.kind === "unavailable") return /** @type {LocalizedString} */ (`Odkaz sa neskrátil: skracovač nebol dostupný.`);
	if (i?.kind === "timed_out") return /** @type {LocalizedString} */ (`Odkaz sa neskrátil: skracovač neodpovedal včas.`);
	if (i?.kind === "url_blocked") return /** @type {LocalizedString} */ (`Odkaz sa neskrátil: adresa skracovača nie je povolená.`);
	if (i?.kind === "conflict") return /** @type {LocalizedString} */ (`Odkaz sa neskrátil: skracovač už má pod týmto označením iný odkaz.`);
	if (i?.kind === "invalid_response") return /** @type {LocalizedString} */ (`Odkaz sa neskrátil: odpovedi skracovača sa nedalo porozumieť.`);
	return /** @type {LocalizedString} */ (`Odkaz sa neskrátil.`)
};

export const post_short_link_pending = /** @type {(inputs: Post_Short_Link_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skráti sa pri uverejnení`)
};

export const post_short_links_title = /** @type {(inputs: Post_Short_Links_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skrátené odkazy`)
};

export const post_signature = /** @type {(inputs: Post_SignatureInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Podpis: ${i?.text}`)
};

export const queue_all_done = /** @type {(inputs: Queue_All_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nič ďalšie nečaká na schválenie.`)
};

export const queue_empty = /** @type {(inputs: Queue_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nič tu nečaká na schválenie.`)
};

export const queue_failed = /** @type {(inputs: Queue_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ostatné žiadosti sa nepodarilo načítať.`)
};

export const queue_title = /** @type {(inputs: Queue_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na schválenie`)
};

export const queue_truncated = /** @type {(inputs: Queue_TruncatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zoznam je plný. Na schválenie čaká viac príspevkov, ako ukazuje.`)
};

export const rest_cancel = /** @type {(inputs: Rest_CancelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušiť zvyšok`)
};

export const rest_cancel_body = /** @type {(inputs: Rest_Cancel_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uverejnený príspevok zostane. Odpovede a prvý komentár, ktoré ešte nevyšli, sa už neodošlú.`)
};

export const rest_cancel_keep = /** @type {(inputs: Rest_Cancel_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ponechať`)
};

export const rest_cancel_title = /** @type {(inputs: Rest_Cancel_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušiť to, čo sa ešte neodoslalo?`)
};

export const rest_next = /** @type {(inputs: Rest_NextInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Ďalšia časť: ${i?.when}`)
};

export const series_next = /** @type {(inputs: Series_NextInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Ďalší: ${i?.when} (${i?.tz})`)
};

export const series_resume = /** @type {(inputs: Series_ResumeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obnoviť sériu`)
};

export const series_state = /** @type {(inputs: Series_StateInputs) => LocalizedString} */ (i) => {
	if (i?.state === "paused") return /** @type {LocalizedString} */ (`Pozastavená: vlastník série už nemôže plánovať.`);
	if (i?.state === "ended") return /** @type {LocalizedString} */ (`Séria skončila.`);
	if (i?.state === "failed") return /** @type {LocalizedString} */ (`Pozastavená: príspevok sa nepodarilo naplánovať.`);
	return /** @type {LocalizedString} */ (`Séria bola zastavená.`)
};

export const series_stop = /** @type {(inputs: Series_StopInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zastaviť sériu`)
};

export const series_stop_body = /** @type {(inputs: Series_Stop_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zastaviť túto sériu? Už vytvorené príspevky zostanú, ako sú.`)
};

export const short_link_clicks = /** @type {(inputs: Short_Link_ClicksInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.value} kliknutie`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.value} kliknutia`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.value} kliknutia`);
	return /** @type {LocalizedString} */ (`${i?.value} kliknutí`)
};

export const short_link_clicks_unread = /** @type {(inputs: Short_Link_Clicks_UnreadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kliknutia sa ešte nenačítali`)
};

export const video_pause = /** @type {(inputs: Video_PauseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pozastaviť video`)
};

export const video_play = /** @type {(inputs: Video_PlayInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Prehrať video`)
};

export const video_position = /** @type {(inputs: Video_PositionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pozícia vo videu`)
};

export const video_sound_off = /** @type {(inputs: Video_Sound_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vypnúť zvuk`)
};

export const video_sound_on = /** @type {(inputs: Video_Sound_OnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zapnúť zvuk`)
};