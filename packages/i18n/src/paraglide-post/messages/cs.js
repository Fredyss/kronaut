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
	return /** @type {LocalizedString} */ (`Schválit`)
};

export const approval_changed_after = /** @type {(inputs: Approval_Changed_AfterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek se po schválení změnil: požádejte o schválení znovu.`)
};

export const approval_changes_requested = /** @type {(inputs: Approval_Changes_RequestedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyžádány úpravy`)
};

export const approval_error_closed = /** @type {(inputs: Approval_Error_ClosedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`O žádosti už bylo rozhodnuto. Zobrazuje se aktuální stav.`)
};

export const approval_not_approver = /** @type {(inputs: Approval_Not_ApproverInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V tomto pracovním prostoru nemůžete rozhodovat o schváleních.`)
};

export const approval_progress = /** @type {(inputs: Approval_ProgressInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.approved} z ${i?.count} potřebného schválení`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.approved} z ${i?.count} potřebných schválení`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.approved} z ${i?.count} potřebného schválení`);
	return /** @type {LocalizedString} */ (`${i?.approved} z ${i?.count} potřebných schválení`)
};

export const approval_reject = /** @type {(inputs: Approval_RejectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zamítnout`)
};

export const approval_request_again = /** @type {(inputs: Approval_Request_AgainInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Znovu požádat o schválení`)
};

export const approval_request_changes = /** @type {(inputs: Approval_Request_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyžádat úpravy`)
};

export const approval_requested_by_key = /** @type {(inputs: Approval_Requested_By_KeyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Žádost od API klíče, ${i?.when}`)
};

export const approval_requested_by_member = /** @type {(inputs: Approval_Requested_By_MemberInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Žádost od jiného člena, ${i?.when}`)
};

export const approval_requested_by_you = /** @type {(inputs: Approval_Requested_By_YouInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Žádost od vás, ${i?.when}`)
};

export const approval_self = /** @type {(inputs: Approval_SelfInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`O vlastní žádosti nemůžete rozhodnout.`)
};

export const approval_state_approved = /** @type {(inputs: Approval_State_ApprovedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schváleno`)
};

export const approval_state_open = /** @type {(inputs: Approval_State_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čeká na schválení`)
};

export const approval_state_rejected = /** @type {(inputs: Approval_State_RejectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zamítnuto`)
};

export const approval_state_revoked = /** @type {(inputs: Approval_State_RevokedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odvoláno`)
};

export const approval_state_voided = /** @type {(inputs: Approval_State_VoidedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Už neplatí`)
};

export const approval_state_withdrawn = /** @type {(inputs: Approval_State_WithdrawnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Staženo`)
};

export const approval_title = /** @type {(inputs: Approval_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schválení`)
};

export const approval_tolerance = /** @type {(inputs: Approval_ToleranceInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`± ${i?.count} minuta`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`± ${i?.count} minuty`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`± ${i?.count} minuty`);
	return /** @type {LocalizedString} */ (`± ${i?.count} minut`)
};

export const approval_void_content = /** @type {(inputs: Approval_Void_ContentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obsah se po žádosti změnil.`)
};

export const approval_void_destinations = /** @type {(inputs: Approval_Void_DestinationsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanály se po žádosti změnily.`)
};

export const approval_void_policy = /** @type {(inputs: Approval_Void_PolicyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pravidla schvalování se změnila.`)
};

export const approval_void_post_deleted = /** @type {(inputs: Approval_Void_Post_DeletedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek byl smazán.`)
};

export const approval_void_schedule = /** @type {(inputs: Approval_Void_ScheduleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čas se po žádosti změnil.`)
};

export const approval_withdraw = /** @type {(inputs: Approval_WithdrawInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stáhnout žádost`)
};

export const changes_hint = /** @type {(inputs: Changes_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poznámka se přidá mezi komentáře k tomuto příspěvku. Přečtou si ji i lidé, kteří mají odkaz k jeho posouzení.`)
};

export const changes_label = /** @type {(inputs: Changes_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Co je potřeba změnit? (nepovinné)`)
};

export const changes_note_failed = /** @type {(inputs: Changes_Note_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poznámka se neuložila, proto se o ničem nerozhodlo. Zkuste to znovu.`)
};

export const channel_cancel = /** @type {(inputs: Channel_CancelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušit tento kanál`)
};

export const channel_cancel_body = /** @type {(inputs: Channel_Cancel_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na tomto kanálu příspěvek nevyjde. Ostatní kanály zůstanou, jak jsou.`)
};

export const channel_cancel_title = /** @type {(inputs: Channel_Cancel_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušit tento kanál?`)
};

export const checks_connected = /** @type {(inputs: Checks_ConnectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanály jsou připojené`)
};

export const checks_disconnected = /** @type {(inputs: Checks_DisconnectedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: kanál je potřeba znovu připojit`)
};

export const checks_failed = /** @type {(inputs: Checks_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obsah se nepodařilo zkontrolovat. Přečtěte si ho pozorně.`)
};

export const checks_issue = /** @type {(inputs: Checks_IssueInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.issue}`)
};

export const checks_passed = /** @type {(inputs: Checks_PassedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text, média a nastavení vyhovují každé síti`)
};

export const checks_title = /** @type {(inputs: Checks_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zkontrolováno`)
};

export const comments_author_key = /** @type {(inputs: Comments_Author_KeyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`API klíč`)
};

export const comments_author_member = /** @type {(inputs: Comments_Author_MemberInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Člen týmu`)
};

export const comments_author_reviewer = /** @type {(inputs: Comments_Author_ReviewerInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.name} (recenzent)`)
};

export const comments_author_reviewer_unnamed = /** @type {(inputs: Comments_Author_Reviewer_UnnamedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Recenzent`)
};

export const comments_empty = /** @type {(inputs: Comments_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatím bez komentářů.`)
};

export const comments_failed = /** @type {(inputs: Comments_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentáře se nepodařilo načíst.`)
};

export const comments_forbidden = /** @type {(inputs: Comments_ForbiddenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tady už nemůžete komentovat.`)
};

export const comments_label = /** @type {(inputs: Comments_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přidat komentář`)
};

export const comments_more = /** @type {(inputs: Comments_MoreInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobrazit další komentáře`)
};

export const comments_not_sent = /** @type {(inputs: Comments_Not_SentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentář se neodeslal. Zkuste to znovu.`)
};

export const comments_parent_gone = /** @type {(inputs: Comments_Parent_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentář, na který odpovídáte, byl smazán. Pošlete text jako nový komentář.`)
};

export const comments_post_gone = /** @type {(inputs: Comments_Post_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento příspěvek byl smazán, proto se komentář neodeslal.`)
};

export const comments_reply = /** @type {(inputs: Comments_ReplyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odpovědět`)
};

export const comments_reply_cancel = /** @type {(inputs: Comments_Reply_CancelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušit`)
};

export const comments_reply_label = /** @type {(inputs: Comments_Reply_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše odpověď`)
};

export const comments_reply_submit = /** @type {(inputs: Comments_Reply_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odeslat odpověď`)
};

export const comments_sending = /** @type {(inputs: Comments_SendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odesíláme…`)
};

export const comments_submit = /** @type {(inputs: Comments_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odeslat komentář`)
};

export const comments_title = /** @type {(inputs: Comments_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentáře`)
};

export const comments_verified = /** @type {(inputs: Comments_VerifiedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`E-mail potvrzen`)
};

export const content_below = /** @type {(inputs: Content_BelowInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Níže ještě: ${i?.parts}`)
};

export const content_empty = /** @type {(inputs: Content_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bez textu`)
};

export const content_label = /** @type {(inputs: Content_LabelInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Co se zveřejní na kanálu ${i?.channel}`)
};

export const cover_result_not_set = /** @type {(inputs: Cover_Result_Not_SetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Úvodní obrázek není nastavený.`)
};

export const cover_result_over = /** @type {(inputs: Cover_Result_OverInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čas na nastavení úvodního obrázku vypršel. Výsledek ještě není zapsaný.`)
};

export const cover_result_set = /** @type {(inputs: Cover_Result_SetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Úvodní obrázek je nastavený.`)
};

export const cover_result_stop = /** @type {(inputs: Cover_Result_StopInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přestat nastavovat úvodní obrázek`)
};

export const cover_result_stop_body = /** @type {(inputs: Cover_Result_Stop_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Udělejte to, když jste obrázek v síti nastavili sami, aby ho Kronaut nepřepsal. Video zůstane zveřejněné. Znovu to spustit nejde.`)
};

export const cover_result_stop_keep = /** @type {(inputs: Cover_Result_Stop_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zkoušet dál`)
};

export const cover_result_stop_title = /** @type {(inputs: Cover_Result_Stop_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přestat nastavovat úvodní obrázek?`)
};

export const cover_result_stopped = /** @type {(inputs: Cover_Result_StoppedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut už úvodní obrázek nenastavuje.`)
};

export const cover_result_stopped_unclear = /** @type {(inputs: Cover_Result_Stopped_UnclearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut už úvodní obrázek nenastavuje. Jedna odpověď byla nejasná, takže už může být nastavený.`)
};

export const cover_result_stopping = /** @type {(inputs: Cover_Result_StoppingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut skončí po pokusu, který právě probíhá.`)
};

export const cover_result_title = /** @type {(inputs: Cover_Result_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Úvodní obrázek`)
};

export const cover_result_unclear = /** @type {(inputs: Cover_Result_UnclearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Úvodní obrázek možná chybí. Podívejte se na video.`)
};

export const cover_result_waiting = /** @type {(inputs: Cover_Result_WaitingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kronaut nastaví úvodní obrázek, až bude video připravené. Zkouší to do ${i?.when}.`)
};

export const cover_result_waits_app = /** @type {(inputs: Cover_Result_Waits_AppInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poslední pokus: aplikace sítě nefunguje. Může ji zkontrolovat správce.`)
};

export const cover_result_waits_channel = /** @type {(inputs: Cover_Result_Waits_ChannelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poslední pokus: kanál je potřeba znovu připojit.`)
};

export const cover_result_waits_network = /** @type {(inputs: Cover_Result_Waits_NetworkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poslední pokus: síť obrázek nepřevzala.`)
};

export const cover_result_waits_processing = /** @type {(inputs: Cover_Result_Waits_ProcessingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poslední pokus: síť video ještě zpracovává.`)
};

export const cover_result_waits_quota = /** @type {(inputs: Cover_Result_Waits_QuotaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poslední pokus: limit sítě je vyčerpaný.`)
};

export const cover_result_waits_unclear = /** @type {(inputs: Cover_Result_Waits_UnclearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poslední pokus: odpověď byla nejasná, proto Kronaut pošle stejný obrázek znovu.`)
};

export const decided_approve = /** @type {(inputs: Decided_ApproveInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Schválili jste „${i?.text}“.`)
};

export const decided_changes = /** @type {(inputs: Decided_ChangesInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vyžádali jste úpravy příspěvku „${i?.text}“.`)
};

export const decided_more = /** @type {(inputs: Decided_MoreInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Ještě ${i?.count} schválený příspěvek není naplánovaný`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Ještě ${i?.count} schválené příspěvky nejsou naplánované`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Ještě ${i?.count} schváleného příspěvku není naplánovaného`);
	return /** @type {LocalizedString} */ (`Ještě ${i?.count} schválených příspěvků není naplánovaných`)
};

export const decided_open = /** @type {(inputs: Decided_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobrazit`)
};

export const decided_pick_time = /** @type {(inputs: Decided_Pick_TimeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vybrat čas`)
};

export const decided_reject = /** @type {(inputs: Decided_RejectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Zamítli jste „${i?.text}“.`)
};

export const decided_series = /** @type {(inputs: Decided_SeriesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Série ho naplánuje během několika minut, pokud není pozastavená nebo zastavená.`)
};

export const decided_unscheduled = /** @type {(inputs: Decided_UnscheduledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek zatím není naplánovaný.`)
};

export const decided_waits = /** @type {(inputs: Decided_WaitsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Potřebuje ještě další schválení.`)
};

export const decision_label = /** @type {(inputs: Decision_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše rozhodnutí`)
};

export const decision_refreshing = /** @type {(inputs: Decision_RefreshingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek se změnil. Načítáme jeho aktuální verzi…`)
};

export const evergreen_copies = /** @type {(inputs: Evergreen_CopiesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poslední kopie`)
};

export const evergreen_copy = /** @type {(inputs: Evergreen_CopyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}, ${i?.when}`)
};

export const evergreen_label = /** @type {(inputs: Evergreen_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nadčasový příspěvek`)
};

export const evergreen_media_cleared = /** @type {(inputs: Evergreen_Media_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video tohoto příspěvku bylo po zveřejnění smazáno. Duplikujte příspěvek a do kopie přidejte video znovu. Pokud je to stejný soubor, vrátí se i sem.`)
};

export const evergreen_reason = /** @type {(inputs: Evergreen_ReasonInputs) => LocalizedString} */ (i) => {
	if (i?.reason === "owner_lost") return /** @type {LocalizedString} */ (`Vyřazen: jeho vlastník už nemůže plánovat příspěvky.`);
	return /** @type {LocalizedString} */ (`Vyřazen: kopii se nepodařilo vytvořit.`)
};

export const fact_audience = /** @type {(inputs: Fact_AudienceInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Publikum`)
};

export const fact_board = /** @type {(inputs: Fact_BoardInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nástěnka`)
};

export const fact_channel_default = /** @type {(inputs: Fact_Channel_DefaultInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Podle nastavení kanálu`)
};

export const fact_cover = /** @type {(inputs: Fact_CoverInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Úvodní obrázek z času ${i?.seconds} s`)
};

export const fact_kids = /** @type {(inputs: Fact_KidsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Určeno pro děti`)
};

export const fact_link = /** @type {(inputs: Fact_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz`)
};

export const fact_missing = /** @type {(inputs: Fact_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nenastaveno`)
};

export const fact_not_kids = /** @type {(inputs: Fact_Not_KidsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Není určeno pro děti`)
};

export const fact_ping = /** @type {(inputs: Fact_PingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`@everyone a @here upozorní lidi`)
};

export const fact_private = /** @type {(inputs: Fact_PrivateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Soukromé`)
};

export const fact_public = /** @type {(inputs: Fact_PublicInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Veřejné`)
};

export const fact_silent = /** @type {(inputs: Fact_SilentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odešle se bez oznámení`)
};

export const fact_title = /** @type {(inputs: Fact_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Název`)
};

export const fact_unlisted = /** @type {(inputs: Fact_UnlistedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Neveřejné`)
};

export const fact_visibility = /** @type {(inputs: Fact_VisibilityInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Viditelnost`)
};

export const fact_youtube_tags = /** @type {(inputs: Fact_Youtube_TagsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tagy na YouTube`)
};

export const item_delay = /** @type {(inputs: Item_DelayInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.time} po předchozí části`)
};

export const item_first_comment = /** @type {(inputs: Item_First_CommentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`První komentář`)
};

export const item_reply = /** @type {(inputs: Item_ReplyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odpověď ${i?.position}`)
};

export const media_alt = /** @type {(inputs: Media_AltInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Alternativní text: ${i?.text}`)
};

export const media_download_named = /** @type {(inputs: Media_Download_NamedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Stáhnout: ${i?.name}`)
};

export const media_file = /** @type {(inputs: Media_FileInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Soubor ${i?.position}`)
};

export const media_image = /** @type {(inputs: Media_ImageInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Obrázek ${i?.position}`)
};

export const media_no_alt = /** @type {(inputs: Media_No_AltInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bez alternativního textu`)
};

export const media_unavailable = /** @type {(inputs: Media_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento soubor nejde zobrazit. Na tento náhled se nespoléhejte.`)
};

export const media_unplayable = /** @type {(inputs: Media_UnplayableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Toto video tu nejde přehrát. Vidíte jen obrázek z něj.`)
};

export const media_video = /** @type {(inputs: Media_VideoInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Video ${i?.position}`)
};

export const media_videos = /** @type {(inputs: Media_VideosInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} video`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} videa`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} videa`);
	return /** @type {LocalizedString} */ (`${i?.count} videí`)
};

export const networks_label = /** @type {(inputs: Networks_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobrazení jako na`)
};

export const networks_own = /** @type {(inputs: Networks_OwnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`vlastní verze`)
};

export const note_from_key = /** @type {(inputs: Note_From_KeyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poznámka od agenta`)
};

export const note_from_member = /** @type {(inputs: Note_From_MemberInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poznámka od žadatele`)
};

export const note_from_you = /** @type {(inputs: Note_From_YouInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše poznámka`)
};

export const post_copy_link = /** @type {(inputs: Post_Copy_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kopírovat odkaz`)
};

export const post_customized = /** @type {(inputs: Post_CustomizedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text upravený pro tento kanál`)
};

export const post_link_copied = /** @type {(inputs: Post_Link_CopiedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz je zkopírovaný.`)
};

export const post_link_copy_failed = /** @type {(inputs: Post_Link_Copy_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz se nepodařilo zkopírovat.`)
};

export const post_published_at = /** @type {(inputs: Post_Published_AtInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Zveřejněno ${i?.when}`)
};

export const post_schedule_asap = /** @type {(inputs: Post_Schedule_AsapInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Co nejdřív`)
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
	if (i?.kind === "unauthorized") return /** @type {LocalizedString} */ (`Odkaz se nezkrátil: zkracovač odmítl klíč API.`);
	if (i?.kind === "refused") return /** @type {LocalizedString} */ (`Odkaz se nezkrátil: zkracovač ho odmítl.`);
	if (i?.kind === "rate_limited") return /** @type {LocalizedString} */ (`Odkaz se nezkrátil: zkracovač dostal příliš mnoho požadavků.`);
	if (i?.kind === "unavailable") return /** @type {LocalizedString} */ (`Odkaz se nezkrátil: zkracovač nebyl dostupný.`);
	if (i?.kind === "timed_out") return /** @type {LocalizedString} */ (`Odkaz se nezkrátil: zkracovač neodpověděl včas.`);
	if (i?.kind === "url_blocked") return /** @type {LocalizedString} */ (`Odkaz se nezkrátil: adresa zkracovače není povolená.`);
	if (i?.kind === "conflict") return /** @type {LocalizedString} */ (`Odkaz se nezkrátil: zkracovač už má pod tímto označením jiný odkaz.`);
	if (i?.kind === "invalid_response") return /** @type {LocalizedString} */ (`Odkaz se nezkrátil: odpovědi zkracovače se nedalo porozumět.`);
	return /** @type {LocalizedString} */ (`Odkaz se nezkrátil.`)
};

export const post_short_link_pending = /** @type {(inputs: Post_Short_Link_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zkrátí se při zveřejnění`)
};

export const post_short_links_title = /** @type {(inputs: Post_Short_Links_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zkrácené odkazy`)
};

export const post_signature = /** @type {(inputs: Post_SignatureInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Podpis: ${i?.text}`)
};

export const queue_all_done = /** @type {(inputs: Queue_All_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nic dalšího nečeká na schválení.`)
};

export const queue_empty = /** @type {(inputs: Queue_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nic tu nečeká na schválení.`)
};

export const queue_failed = /** @type {(inputs: Queue_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ostatní žádosti se nepodařilo načíst.`)
};

export const queue_title = /** @type {(inputs: Queue_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ke schválení`)
};

export const queue_truncated = /** @type {(inputs: Queue_TruncatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Seznam je plný. Na schválení čeká více příspěvků, než kolik ukazuje.`)
};

export const rest_cancel = /** @type {(inputs: Rest_CancelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušit zbytek`)
};

export const rest_cancel_body = /** @type {(inputs: Rest_Cancel_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zveřejněný příspěvek zůstane. Odpovědi a první komentář, které ještě nevyšly, se už neodešlou.`)
};

export const rest_cancel_keep = /** @type {(inputs: Rest_Cancel_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ponechat`)
};

export const rest_cancel_title = /** @type {(inputs: Rest_Cancel_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušit to, co se ještě neodeslalo?`)
};

export const rest_next = /** @type {(inputs: Rest_NextInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Další část: ${i?.when}`)
};

export const series_next = /** @type {(inputs: Series_NextInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Další: ${i?.when} (${i?.tz})`)
};

export const series_resume = /** @type {(inputs: Series_ResumeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obnovit sérii`)
};

export const series_state = /** @type {(inputs: Series_StateInputs) => LocalizedString} */ (i) => {
	if (i?.state === "paused") return /** @type {LocalizedString} */ (`Pozastaveno: vlastník série už nemůže plánovat.`);
	if (i?.state === "ended") return /** @type {LocalizedString} */ (`Série skončila.`);
	if (i?.state === "failed") return /** @type {LocalizedString} */ (`Pozastaveno: příspěvek se nepodařilo naplánovat.`);
	return /** @type {LocalizedString} */ (`Série byla zastavena.`)
};

export const series_stop = /** @type {(inputs: Series_StopInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zastavit sérii`)
};

export const series_stop_body = /** @type {(inputs: Series_Stop_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zastavit tuto sérii? Již vytvořené příspěvky zůstanou, jak jsou.`)
};

export const short_link_clicks = /** @type {(inputs: Short_Link_ClicksInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.value} kliknutí`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.value} kliknutí`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.value} kliknutí`);
	return /** @type {LocalizedString} */ (`${i?.value} kliknutí`)
};

export const short_link_clicks_unread = /** @type {(inputs: Short_Link_Clicks_UnreadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kliknutí se ještě nenačetla`)
};

export const video_pause = /** @type {(inputs: Video_PauseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pozastavit video`)
};

export const video_play = /** @type {(inputs: Video_PlayInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přehrát video`)
};

export const video_position = /** @type {(inputs: Video_PositionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pozice ve videu`)
};

export const video_sound_off = /** @type {(inputs: Video_Sound_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vypnout zvuk`)
};

export const video_sound_on = /** @type {(inputs: Video_Sound_OnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zapnout zvuk`)
};