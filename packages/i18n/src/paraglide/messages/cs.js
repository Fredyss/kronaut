/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Account_LogoutInputs */
/** @typedef {{}} Account_Logout_CodesInputs */
/** @typedef {{}} Account_MenuInputs */
/** @typedef {{ when: NonNullable<unknown> }} Analytics_As_OfInputs */
/** @typedef {{ metric: NonNullable<unknown> }} Analytics_MetricInputs */
/** @typedef {{}} Analytics_MissingInputs */
/** @typedef {{}} Analytics_Not_ReportedInputs */
/** @typedef {{}} Analytics_TitleInputs */
/** @typedef {{}} Analytics_Watch_LateInputs */
/** @typedef {{}} App_NameInputs */
/** @typedef {{}} Approval_ApproveInputs */
/** @typedef {{ when: NonNullable<unknown>, tz: NonNullable<unknown> }} Approval_BoundInputs */
/** @typedef {{}} Approval_Changed_AfterInputs */
/** @typedef {{}} Approval_Changes_RequestedInputs */
/** @typedef {{}} Approval_Error_ClosedInputs */
/** @typedef {{}} Approval_Error_WaitingInputs */
/** @typedef {{}} Approval_Not_ApproverInputs */
/** @typedef {{}} Approval_Note_LabelInputs */
/** @typedef {{}} Approval_Outside_ScheduleInputs */
/** @typedef {{ approved: NonNullable<unknown>, count: NonNullable<unknown> }} Approval_ProgressInputs */
/** @typedef {{}} Approval_Reauth_BodyInputs */
/** @typedef {{}} Approval_Reauth_Body_CodeInputs */
/** @typedef {{}} Approval_Reauth_ConfirmInputs */
/** @typedef {{}} Approval_Reauth_FailedInputs */
/** @typedef {{}} Approval_Reauth_Failed_CodeInputs */
/** @typedef {{}} Approval_Reauth_TitleInputs */
/** @typedef {{}} Approval_RejectInputs */
/** @typedef {{}} Approval_Request_AgainInputs */
/** @typedef {{}} Approval_Request_ChangesInputs */
/** @typedef {{ when: NonNullable<unknown> }} Approval_Requested_By_KeyInputs */
/** @typedef {{ when: NonNullable<unknown> }} Approval_Requested_By_MemberInputs */
/** @typedef {{ when: NonNullable<unknown> }} Approval_Requested_By_YouInputs */
/** @typedef {{}} Approval_Schedule_ApprovedInputs */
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
/** @typedef {{ count: NonNullable<unknown>, ratio: NonNullable<unknown> }} Best_Times_EngagementsInputs */
/** @typedef {{ posts: NonNullable<unknown>, needed: NonNullable<unknown> }} Best_Times_MissingInputs */
/** @typedef {{ count: NonNullable<unknown> }} Best_Times_NoneInputs */
/** @typedef {{}} Best_Times_TitleInputs */
/** @typedef {{ count: NonNullable<unknown>, ratio: NonNullable<unknown> }} Best_Times_ViewsInputs */
/** @typedef {{}} Brand_FilterInputs */
/** @typedef {{}} Brand_Filter_AllInputs */
/** @typedef {{}} Brand_Filter_GoneInputs */
/** @typedef {{}} Brand_NoneInputs */
/** @typedef {{}} Calendar_TitleInputs */
/** @typedef {{}} Calendar_UntitledInputs */
/** @typedef {{}} Calendar_View_DayInputs */
/** @typedef {{}} Change_WaitInputs */
/** @typedef {{}} Channel_Status_ActiveInputs */
/** @typedef {{}} Channel_Status_DisabledInputs */
/** @typedef {{}} Channel_Status_DisconnectedInputs */
/** @typedef {{}} Channel_Status_Needs_ReauthInputs */
/** @typedef {{}} Channels_Brand_ArchivedInputs */
/** @typedef {{}} Channels_Disconnect_DiscordInputs */
/** @typedef {{}} Channels_Disconnect_Discord_BotInputs */
/** @typedef {{}} Channels_Disconnect_GoogleInputs */
/** @typedef {{}} Channels_Disconnect_TelegramInputs */
/** @typedef {{}} Channels_Empty_TitleInputs */
/** @typedef {{ date: NonNullable<unknown> }} Channels_ExpiresInputs */
/** @typedef {{}} CloseInputs */
/** @typedef {{}} Compose_Add_To_QueueInputs */
/** @typedef {{ channels: NonNullable<unknown> }} Compose_Comment_NearInputs */
/** @typedef {{ channel: NonNullable<unknown>, count: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Comment_Too_LongInputs */
/** @typedef {{ channel: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Cover_Issue_Too_LargeInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_Cover_Issue_TypeInputs */
/** @typedef {{}} Compose_DateInputs */
/** @typedef {{ channels: NonNullable<unknown>, network: NonNullable<unknown> }} Compose_Duplicate_TextInputs */
/** @typedef {{}} Compose_Error_ConflictInputs */
/** @typedef {{}} Compose_Error_When_MissingInputs */
/** @typedef {{ position: NonNullable<unknown> }} Compose_Image_PreviewInputs */
/** @typedef {{}} Compose_Image_RemoveInputs */
/** @typedef {{}} Compose_Issue_Comment_EmptyInputs */
/** @typedef {{ channel: NonNullable<unknown>, message: NonNullable<unknown> }} Compose_Issue_On_ChannelInputs */
/** @typedef {{ position: NonNullable<unknown> }} Compose_Issue_Reply_EmptyInputs */
/** @typedef {{ channel: NonNullable<unknown>, network: NonNullable<unknown> }} Compose_Limit_ChannelInputs */
/** @typedef {{ channel: NonNullable<unknown>, chars: NonNullable<unknown> }} Compose_Limit_ForbiddenInputs */
/** @typedef {{ channels: NonNullable<unknown> }} Compose_Limit_NearInputs */
/** @typedef {{ channel: NonNullable<unknown>, count: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Limit_Too_LongInputs */
/** @typedef {{ channel: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Limit_Too_Many_HashtagsInputs */
/** @typedef {{ channel: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Limit_Too_Many_LinksInputs */
/** @typedef {{ channel: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Limit_Too_Many_MentionsInputs */
/** @typedef {{ network: NonNullable<unknown>, count: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Limit_UsageInputs */
/** @typedef {{}} Compose_Preview_TitleInputs */
/** @typedef {{}} Compose_Publish_NowInputs */
/** @typedef {{}} Compose_PublishingInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_Queue_EmptyInputs */
/** @typedef {{ channel: NonNullable<unknown>, when: NonNullable<unknown>, tz: NonNullable<unknown> }} Compose_Queue_NextInputs */
/** @typedef {{ position: NonNullable<unknown>, channels: NonNullable<unknown> }} Compose_Reply_NearInputs */
/** @typedef {{ position: NonNullable<unknown>, channel: NonNullable<unknown>, count: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Reply_Too_LongInputs */
/** @typedef {{ position: NonNullable<unknown>, channel: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Reply_Too_Many_LinksInputs */
/** @typedef {{}} Compose_Request_ApprovalInputs */
/** @typedef {{}} Compose_Requesting_ApprovalInputs */
/** @typedef {{}} Compose_Save_DraftInputs */
/** @typedef {{}} Compose_Saving_DraftInputs */
/** @typedef {{}} Compose_ScheduleInputs */
/** @typedef {{}} Compose_SchedulingInputs */
/** @typedef {{}} Compose_TimeInputs */
/** @typedef {{ tz: NonNullable<unknown> }} Compose_Time_ZoneInputs */
/** @typedef {{}} Compose_Video_Ai_FailedInputs */
/** @typedef {{}} Compose_Video_Ai_SavingInputs */
/** @typedef {{}} Compose_Video_ErrorInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_Video_Issue_AspectInputs */
/** @typedef {{ channel: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Video_Issue_Frame_RateInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_Video_Issue_KindInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_Video_Issue_MetadataInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_Video_Issue_MimeInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_Video_Issue_ResolutionInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_Video_Issue_Resolution_LowInputs */
/** @typedef {{ channel: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Video_Issue_Too_LargeInputs */
/** @typedef {{ channel: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Video_Issue_Too_LongInputs */
/** @typedef {{ channel: NonNullable<unknown>, min: NonNullable<unknown> }} Compose_Video_Issue_Too_ShortInputs */
/** @typedef {{ channel: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Video_Issue_TotalInputs */
/** @typedef {{}} Compose_Video_Preview_CardInputs */
/** @typedef {{}} Compose_Video_Rejected_Stream_MissingInputs */
/** @typedef {{ max: NonNullable<unknown> }} Compose_Video_Rejected_Too_LargeInputs */
/** @typedef {{ max: NonNullable<unknown> }} Compose_Video_Rejected_Too_LongInputs */
/** @typedef {{ min: NonNullable<unknown> }} Compose_Video_Rejected_Too_ShortInputs */
/** @typedef {{}} Compose_Video_Rejected_UnreadableInputs */
/** @typedef {{}} Compose_Video_WaitInputs */
/** @typedef {{}} Compose_When_TitleInputs */
/** @typedef {{ count: NonNullable<unknown>, channel: NonNullable<unknown>, cost: NonNullable<unknown> }} Compose_X_CostInputs */
/** @typedef {{ price: NonNullable<unknown>, linkPrice: NonNullable<unknown> }} Compose_X_Cost_RatesInputs */
/** @typedef {{ network: NonNullable<unknown> }} Cover_By_HandInputs */
/** @typedef {{ ratio: NonNullable<unknown> }} Cover_PartInputs */
/** @typedef {{ network: NonNullable<unknown> }} Cover_PartsInputs */
/** @typedef {{}} Cover_TitleInputs */
/** @typedef {{}} Cover_UnavailableInputs */
/** @typedef {{ network: NonNullable<unknown> }} Cover_UnusedInputs */
/** @typedef {{}} Destination_State_Awaiting_ManualInputs */
/** @typedef {{}} Destination_State_BlockedInputs */
/** @typedef {{}} Destination_State_CanceledInputs */
/** @typedef {{}} Destination_State_DraftInputs */
/** @typedef {{}} Destination_State_FailedInputs */
/** @typedef {{}} Destination_State_Part_WaitingInputs */
/** @typedef {{}} Destination_State_PublishedInputs */
/** @typedef {{}} Destination_State_PublishingInputs */
/** @typedef {{}} Destination_State_Retry_WaitInputs */
/** @typedef {{}} Destination_State_ScheduledInputs */
/** @typedef {{}} Destination_State_UnconfirmedInputs */
/** @typedef {{}} Destination_State_VerifyingInputs */
/** @typedef {{}} Dialog_CloseInputs */
/** @typedef {{}} DismissInputs */
/** @typedef {{}} Duplicate_AckInputs */
/** @typedef {{}} Duplicate_BodyInputs */
/** @typedef {{}} Duplicate_ConfirmInputs */
/** @typedef {{}} Duplicate_TitleInputs */
/** @typedef {{}} Error_Approval_RequiredInputs */
/** @typedef {{}} Error_ChangedInputs */
/** @typedef {{}} Error_Destination_LiveInputs */
/** @typedef {{}} Error_ForbiddenInputs */
/** @typedef {{}} Error_GenericInputs */
/** @typedef {{}} Error_In_UseInputs */
/** @typedef {{}} Error_Invalid_CredentialsInputs */
/** @typedef {{}} Error_Invalid_RequestInputs */
/** @typedef {{}} Error_Limit_ReachedInputs */
/** @typedef {{}} Error_Logout_FailedInputs */
/** @typedef {{}} Error_Media_ClearedInputs */
/** @typedef {{}} Error_Not_EditableInputs */
/** @typedef {{}} Error_Not_FoundInputs */
/** @typedef {{}} Error_Rate_LimitedInputs */
/** @typedef {{}} Error_Too_LargeInputs */
/** @typedef {{}} Error_Try_AgainInputs */
/** @typedef {{}} Error_UnavailableInputs */
/** @typedef {{}} Error_UnconfirmedInputs */
/** @typedef {{}} Error_Unsupported_TypeInputs */
/** @typedef {{}} Factor_Bar_HideInputs */
/** @typedef {{}} Factor_Bar_TextInputs */
/** @typedef {{}} Group_FilterInputs */
/** @typedef {{}} Group_Filter_AllInputs */
/** @typedef {{}} Group_Filter_GoneInputs */
/** @typedef {{ count: NonNullable<unknown> }} Inbox_BadgeInputs */
/** @typedef {{ count: NonNullable<unknown> }} Inbox_Badge_OverflowInputs */
/** @typedef {{}} Inbox_CancelInputs */
/** @typedef {{}} Inbox_Confirm_BackInputs */
/** @typedef {{}} Inbox_Load_FailedInputs */
/** @typedef {{}} Issue_Alt_Text_RequiredInputs */
/** @typedef {{}} Issue_Alt_Text_Too_LongInputs */
/** @typedef {{}} Issue_Aspect_Out_Of_RangeInputs */
/** @typedef {{}} Issue_Board_GoneInputs */
/** @typedef {{}} Issue_Business_Account_RequiredInputs */
/** @typedef {{}} Issue_Cover_After_The_EndInputs */
/** @typedef {{}} Issue_Cover_Too_LargeInputs */
/** @typedef {{}} Issue_Cover_Too_Many_MomentsInputs */
/** @typedef {{}} Issue_Cover_Too_SlowInputs */
/** @typedef {{}} Issue_Cover_Type_UnsupportedInputs */
/** @typedef {{}} Issue_Cover_UnreadableInputs */
/** @typedef {{}} Issue_Credits_DepletedInputs */
/** @typedef {{}} Issue_Delay_Needs_AutomaticInputs */
/** @typedef {{}} Issue_Delay_Not_AllowedInputs */
/** @typedef {{}} Issue_Delays_Too_LongInputs */
/** @typedef {{}} Issue_Duration_Too_LongInputs */
/** @typedef {{}} Issue_Duration_Too_ShortInputs */
/** @typedef {{}} Issue_File_Too_LargeInputs */
/** @typedef {{}} Issue_Forbidden_CharactersInputs */
/** @typedef {{}} Issue_Forum_Channel_UnsupportedInputs */
/** @typedef {{}} Issue_Frame_Rate_Too_HighInputs */
/** @typedef {{}} Issue_GenericInputs */
/** @typedef {{}} Issue_Image_Sides_Too_LongInputs */
/** @typedef {{}} Issue_Image_Too_NarrowInputs */
/** @typedef {{}} Issue_Image_Too_WideInputs */
/** @typedef {{}} Issue_In_PastInputs */
/** @typedef {{}} Issue_Invalid_Item_RolesInputs */
/** @typedef {{}} Issue_Invalid_RepeatInputs */
/** @typedef {{}} Issue_Invalid_Time_ZoneInputs */
/** @typedef {{}} Issue_Item_EmptyInputs */
/** @typedef {{}} Issue_Media_ClearedInputs */
/** @typedef {{}} Issue_Media_Kind_UnsupportedInputs */
/** @typedef {{}} Issue_Media_Metadata_MissingInputs */
/** @typedef {{}} Issue_Media_Not_AllowedInputs */
/** @typedef {{}} Issue_Media_RepeatedInputs */
/** @typedef {{}} Issue_Media_Total_Too_LargeInputs */
/** @typedef {{}} Issue_Mime_UnsupportedInputs */
/** @typedef {{}} Issue_Missing_AccessInputs */
/** @typedef {{}} Issue_Missing_PermissionsInputs */
/** @typedef {{}} Issue_Mixed_Media_UnsupportedInputs */
/** @typedef {{}} Issue_No_ItemsInputs */
/** @typedef {{}} Issue_Not_ReadyInputs */
/** @typedef {{}} Issue_Post_Type_UnavailableInputs */
/** @typedef {{}} Issue_Provider_UnavailableInputs */
/** @typedef {{}} Issue_Queue_EmptyInputs */
/** @typedef {{}} Issue_Queue_FullInputs */
/** @typedef {{}} Issue_Repeat_BlockedInputs */
/** @typedef {{}} Issue_Repeat_Manual_OnlyInputs */
/** @typedef {{}} Issue_Resolution_Too_HighInputs */
/** @typedef {{}} Issue_Resolution_Too_LowInputs */
/** @typedef {{}} Issue_Rest_Too_LateInputs */
/** @typedef {{}} Issue_Setting_RequiredInputs */
/** @typedef {{}} Issue_Tag_UnknownInputs */
/** @typedef {{}} Issue_Text_Too_LongInputs */
/** @typedef {{}} Issue_Too_Few_MediaInputs */
/** @typedef {{}} Issue_Too_LargeInputs */
/** @typedef {{}} Issue_Too_Many_HashtagsInputs */
/** @typedef {{}} Issue_Too_Many_LinksInputs */
/** @typedef {{}} Issue_Too_Many_MediaInputs */
/** @typedef {{}} Issue_Too_Many_MentionsInputs */
/** @typedef {{}} Issue_Too_Many_VideosInputs */
/** @typedef {{}} Issue_Unknown_Post_TypeInputs */
/** @typedef {{}} LoadingInputs */
/** @typedef {{}} Locale_CsInputs */
/** @typedef {{}} Locale_EnInputs */
/** @typedef {{}} Locale_LabelInputs */
/** @typedef {{}} Locale_Save_FailedInputs */
/** @typedef {{}} Locale_SkInputs */
/** @typedef {{}} Login_Changes_UnsureInputs */
/** @typedef {{}} Login_Code_App_HintInputs */
/** @typedef {{}} Login_Code_App_OffInputs */
/** @typedef {{}} Login_Code_App_Off_SessionInputs */
/** @typedef {{}} Login_Code_BackInputs */
/** @typedef {{}} Login_Code_ExpiredInputs */
/** @typedef {{}} Login_Code_IncorrectInputs */
/** @typedef {{}} Login_Code_LabelInputs */
/** @typedef {{}} Login_Code_NoneInputs */
/** @typedef {{}} Login_Code_Passkey_OnlyInputs */
/** @typedef {{}} Login_Code_Recovery_HintInputs */
/** @typedef {{}} Login_Code_Recovery_IncorrectInputs */
/** @typedef {{}} Login_Code_Recovery_LabelInputs */
/** @typedef {{}} Login_Code_TitleInputs */
/** @typedef {{}} Login_Code_Use_AppInputs */
/** @typedef {{}} Login_Code_Use_RecoveryInputs */
/** @typedef {{}} Login_EmailInputs */
/** @typedef {{}} Login_Factor_UnsureInputs */
/** @typedef {{}} Login_New_HereInputs */
/** @typedef {{}} Login_OrInputs */
/** @typedef {{}} Login_PasskeyInputs */
/** @typedef {{}} Login_Passkey_FailedInputs */
/** @typedef {{}} Login_PasswordInputs */
/** @typedef {{}} Login_Password_SetInputs */
/** @typedef {{}} Login_Password_UnsureInputs */
/** @typedef {{}} Login_Session_ExpiredInputs */
/** @typedef {{}} Login_SubmitInputs */
/** @typedef {{}} Login_SubmittingInputs */
/** @typedef {{}} Login_SubtitleInputs */
/** @typedef {{}} Login_TitleInputs */
/** @typedef {{}} Media_DownloadInputs */
/** @typedef {{}} Media_Download_FailedInputs */
/** @typedef {{}} Media_Download_SlowInputs */
/** @typedef {{}} Nav_ChannelsInputs */
/** @typedef {{}} Nav_InboxInputs */
/** @typedef {{}} Nav_LabelInputs */
/** @typedef {{}} Nav_MediaInputs */
/** @typedef {{}} No_Workspace_AccountInputs */
/** @typedef {{}} No_Workspace_BodyInputs */
/** @typedef {{}} No_Workspace_TitleInputs */
/** @typedef {{}} Not_Found_BackInputs */
/** @typedef {{}} Not_Found_TitleInputs */
/** @typedef {{}} Notification_Approval_RequestedInputs */
/** @typedef {{}} Notification_ApprovedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Awaiting_ManualInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_ExpiringInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_FailedInputs */
/** @typedef {{}} Notification_GenericInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Needs_ReauthInputs */
/** @typedef {{}} Notification_RejectedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Rest_StoppedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Review_ApprovedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Review_Changes_RequestedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Review_CommentedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Review_RejectedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Standing_Agent_EndedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Standing_RevokedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Standing_UsedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Standing_VoidedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_UnconfirmedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Notifications_ButtonInputs */
/** @typedef {{}} Notifications_EmptyInputs */
/** @typedef {{}} Notifications_Mark_AllInputs */
/** @typedef {{}} Notifications_Mark_FailedInputs */
/** @typedef {{}} Notifications_OlderInputs */
/** @typedef {{}} Notifications_TitleInputs */
/** @typedef {{}} Notifications_UnreadInputs */
/** @typedef {{}} Page_FailedInputs */
/** @typedef {{}} Page_ReloadInputs */
/** @typedef {{ count: NonNullable<unknown> }} Password_Min_LengthInputs */
/** @typedef {{}} Password_Too_LongInputs */
/** @typedef {{}} Password_UnchangedInputs */
/** @typedef {{}} Post_Action_DeleteInputs */
/** @typedef {{}} Post_Action_DuplicateInputs */
/** @typedef {{}} Post_Action_EditInputs */
/** @typedef {{}} Post_Action_StatsInputs */
/** @typedef {{}} Post_Delete_BodyInputs */
/** @typedef {{}} Post_Delete_ConfirmInputs */
/** @typedef {{}} Post_Delete_ForbiddenInputs */
/** @typedef {{}} Post_Delete_KeepInputs */
/** @typedef {{}} Post_Delete_LiveInputs */
/** @typedef {{ count: NonNullable<unknown> }} Post_Delete_PublishedInputs */
/** @typedef {{}} Post_Delete_TitleInputs */
/** @typedef {{ count: NonNullable<unknown> }} Post_Delete_UnconfirmedInputs */
/** @typedef {{}} Post_DeletedInputs */
/** @typedef {{}} Post_Destinations_TitleInputs */
/** @typedef {{}} Post_Discard_BodyInputs */
/** @typedef {{}} Post_Discard_ConfirmInputs */
/** @typedef {{}} Post_Discard_KeepInputs */
/** @typedef {{}} Post_Discard_TitleInputs */
/** @typedef {{}} Post_Edit_TitleInputs */
/** @typedef {{ count: NonNullable<unknown> }} Post_ImagesInputs */
/** @typedef {{}} Post_New_TitleInputs */
/** @typedef {{}} Post_Not_FoundInputs */
/** @typedef {{}} Post_Preview_EmptyInputs */
/** @typedef {{}} Post_Preview_TitleInputs */
/** @typedef {{ when: NonNullable<unknown> }} Post_Scheduled_AtInputs */
/** @typedef {{ kind: NonNullable<unknown> }} Post_Short_Link_FailedInputs */
/** @typedef {{}} Post_Short_Link_PendingInputs */
/** @typedef {{}} Post_Short_Links_TitleInputs */
/** @typedef {{}} Post_Summary_CanceledInputs */
/** @typedef {{}} Post_Summary_Completed_AllInputs */
/** @typedef {{}} Post_Summary_Completed_FailedInputs */
/** @typedef {{}} Post_Summary_Completed_PartialInputs */
/** @typedef {{}} Post_Summary_DraftInputs */
/** @typedef {{}} Post_Summary_In_ProgressInputs */
/** @typedef {{}} Post_Summary_In_ReviewInputs */
/** @typedef {{}} Post_Summary_Needs_ActionInputs */
/** @typedef {{}} Post_Summary_ScheduledInputs */
/** @typedef {{}} Post_TitleInputs */
/** @typedef {{}} Post_ViewInputs */
/** @typedef {{ network: NonNullable<unknown> }} Post_View_OnInputs */
/** @typedef {{}} Provider_BlueskyInputs */
/** @typedef {{}} Provider_DiscordInputs */
/** @typedef {{}} Provider_Discord_BotInputs */
/** @typedef {{}} Provider_FacebookInputs */
/** @typedef {{}} Provider_InstagramInputs */
/** @typedef {{}} Provider_LinkedinInputs */
/** @typedef {{}} Provider_MastodonInputs */
/** @typedef {{}} Provider_PinterestInputs */
/** @typedef {{}} Provider_TelegramInputs */
/** @typedef {{}} Provider_ThreadsInputs */
/** @typedef {{}} Provider_TiktokInputs */
/** @typedef {{}} Provider_X_ComInputs */
/** @typedef {{}} Provider_YoutubeInputs */
/** @typedef {{}} Queue_ZoneInputs */
/** @typedef {{}} Reason_Account_DisabledInputs */
/** @typedef {{}} Reason_Account_DisconnectedInputs */
/** @typedef {{}} Reason_Account_Needs_ReauthInputs */
/** @typedef {{}} Reason_Account_Out_Of_ScopeInputs */
/** @typedef {{}} Reason_Ambiguous_ResponseInputs */
/** @typedef {{}} Reason_App_Credentials_InvalidInputs */
/** @typedef {{}} Reason_Async_Give_UpInputs */
/** @typedef {{}} Reason_Attempts_ExhaustedInputs */
/** @typedef {{}} Reason_Entitlement_ExceededInputs */
/** @typedef {{}} Reason_GenericInputs */
/** @typedef {{}} Reason_Interrupted_After_SendInputs */
/** @typedef {{}} Reason_Late_Window_ExceededInputs */
/** @typedef {{}} Reason_Media_Processing_TimeoutInputs */
/** @typedef {{}} Reason_Permanent_ErrorInputs */
/** @typedef {{}} Reason_Policy_DeniedInputs */
/** @typedef {{}} Reason_Rate_Limit_Beyond_DeadlineInputs */
/** @typedef {{}} Reason_Refresh_Token_LostInputs */
/** @typedef {{}} Reason_Restore_QuarantineInputs */
/** @typedef {{}} Reason_Thread_IncompleteInputs */
/** @typedef {{}} Reason_Verify_InconclusiveInputs */
/** @typedef {{}} Reason_Verify_Window_ElapsedInputs */
/** @typedef {{}} Reauth_Passkey_BodyInputs */
/** @typedef {{}} Reauth_Passkey_ConfirmInputs */
/** @typedef {{}} Reauth_Passkey_FailedInputs */
/** @typedef {{}} Reauth_Passkey_StaleInputs */
/** @typedef {{}} Reauth_Passkey_Stale_Set_UpInputs */
/** @typedef {{}} Reauth_Passkey_TitleInputs */
/** @typedef {{}} Reauth_Set_UpInputs */
/** @typedef {{}} Reauth_Use_PasskeyInputs */
/** @typedef {{}} Reauth_Use_PasswordInputs */
/** @typedef {{}} Repeat_AfterInputs */
/** @typedef {{}} Repeat_DailyInputs */
/** @typedef {{}} Repeat_EndsInputs */
/** @typedef {{}} Repeat_EveryInputs */
/** @typedef {{}} Repeat_LabelInputs */
/** @typedef {{}} Repeat_MonthlyInputs */
/** @typedef {{}} Repeat_NeverInputs */
/** @typedef {{}} Repeat_OnInputs */
/** @typedef {{}} Repeat_WarningInputs */
/** @typedef {{}} Repeat_WeeklyInputs */
/** @typedef {{}} Reset_ConfirmInputs */
/** @typedef {{}} Reset_Invalid_LinkInputs */
/** @typedef {{}} Reset_MismatchInputs */
/** @typedef {{}} Reset_Missing_TokenInputs */
/** @typedef {{}} Reset_PasswordInputs */
/** @typedef {{}} Reset_SubmitInputs */
/** @typedef {{}} Reset_SubmittingInputs */
/** @typedef {{}} Reset_SubtitleInputs */
/** @typedef {{}} Reset_TitleInputs */
/** @typedef {{ count: NonNullable<unknown> }} Restore_Pause_NoticeInputs */
/** @typedef {{}} Restore_Pause_ReviewInputs */
/** @typedef {{ count: NonNullable<unknown> }} Series_CountInputs */
/** @typedef {{ freq: NonNullable<unknown>, count: NonNullable<unknown>, days: NonNullable<unknown>, day: NonNullable<unknown> }} Series_RuleInputs */
/** @typedef {{ date: NonNullable<unknown> }} Series_UntilInputs */
/** @typedef {{}} Settings_SaveInputs */
/** @typedef {{}} Settings_TitleInputs */
/** @typedef {{}} Standing_KeepInputs */
/** @typedef {{}} Standing_NoticeInputs */
/** @typedef {{}} Standing_RevokeInputs */
/** @typedef {{}} Standing_Revoke_BodyInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Standing_Revoke_NamedInputs */
/** @typedef {{}} Standing_Revoke_ShortInputs */
/** @typedef {{}} Standing_Revoke_TitleInputs */
/** @typedef {{}} Standing_RevokedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Standing_Row_CapInputs */
/** @typedef {{}} Standing_Row_PausedInputs */
/** @typedef {{ date: NonNullable<unknown> }} Standing_Row_UntilInputs */
/** @typedef {{ count: NonNullable<unknown> }} Standing_Row_UsedInputs */
/** @typedef {{}} Tags_AddInputs */
/** @typedef {{ name: NonNullable<unknown> }} Tags_CreateInputs */
/** @typedef {{}} Tags_ExistsInputs */
/** @typedef {{ count: NonNullable<unknown> }} Tags_FullInputs */
/** @typedef {{}} Tags_LabelInputs */
/** @typedef {{}} Tags_LimitInputs */
/** @typedef {{}} Tags_No_MatchInputs */
/** @typedef {{}} Tags_NoneInputs */
/** @typedef {{}} Tags_Out_Of_ScopeInputs */
/** @typedef {{ name: NonNullable<unknown> }} Tags_RemoveInputs */
/** @typedef {{}} Technical_DetailsInputs */
/** @typedef {{}} Theme_DarkInputs */
/** @typedef {{}} Theme_LightInputs */
/** @typedef {{}} Tiktok_Approver_ChoseInputs */
/** @typedef {{}} Tiktok_Approver_PicksInputs */
/** @typedef {{}} Tiktok_BrandedInputs */
/** @typedef {{}} Tiktok_Branded_ConsentInputs */
/** @typedef {{}} Tiktok_Branded_HintInputs */
/** @typedef {{}} Tiktok_Branded_LinkInputs */
/** @typedef {{}} Tiktok_Branded_PrivateInputs */
/** @typedef {{}} Tiktok_CommentInputs */
/** @typedef {{}} Tiktok_DiscloseInputs */
/** @typedef {{}} Tiktok_Disclose_HintInputs */
/** @typedef {{}} Tiktok_Disclose_MissingInputs */
/** @typedef {{}} Tiktok_DuetInputs */
/** @typedef {{}} Tiktok_InteractionsInputs */
/** @typedef {{}} Tiktok_Label_PaidInputs */
/** @typedef {{}} Tiktok_Label_PromotionalInputs */
/** @typedef {{}} Tiktok_Music_ConsentInputs */
/** @typedef {{}} Tiktok_Music_LinkInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Tiktok_Panel_TitleInputs */
/** @typedef {{ nickname: NonNullable<unknown> }} Tiktok_Posting_AsInputs */
/** @typedef {{}} Tiktok_PrivacyInputs */
/** @typedef {{}} Tiktok_Privacy_FollowersInputs */
/** @typedef {{}} Tiktok_Privacy_FriendsInputs */
/** @typedef {{}} Tiktok_Privacy_Only_MeInputs */
/** @typedef {{}} Tiktok_Privacy_PublicInputs */
/** @typedef {{}} Tiktok_Private_Until_AuditInputs */
/** @typedef {{}} Tiktok_ProcessingInputs */
/** @typedef {{}} Tiktok_RetryInputs */
/** @typedef {{}} Tiktok_StitchInputs */
/** @typedef {{}} Tiktok_Turned_OffInputs */
/** @typedef {{}} Tiktok_UnreachableInputs */
/** @typedef {{}} Tiktok_Your_BrandInputs */
/** @typedef {{}} Tiktok_Your_Brand_HintInputs */
/** @typedef {{}} Video_ClearedInputs */
/** @typedef {{}} Warning_DirectionInputs */
/** @typedef {{ count: NonNullable<unknown> }} Warning_HiddenInputs */
/** @typedef {{ text: NonNullable<unknown> }} Warning_Hidden_TextInputs */
/** @typedef {{}} Warning_IncompleteInputs */
/** @typedef {{ host: NonNullable<unknown> }} Warning_Link_CredentialsInputs */
/** @typedef {{ host: NonNullable<unknown> }} Warning_Link_EncodedInputs */
/** @typedef {{ host: NonNullable<unknown> }} Warning_Link_Ip_AddressInputs */
/** @typedef {{ host: NonNullable<unknown> }} Warning_Link_LookalikeInputs */
/** @typedef {{ host: NonNullable<unknown> }} Warning_Link_MalformedInputs */
/** @typedef {{ host: NonNullable<unknown> }} Warning_Link_MaskedInputs */
/** @typedef {{}} Warning_LinksInputs */
/** @typedef {{}} Warning_SettingsInputs */
/** @typedef {{}} Warning_TitleInputs */
/** @typedef {{}} Workspace_LabelInputs */
/** @typedef {{}} Write_RetryInputs */
/** @typedef {{}} Write_Retry_SafeInputs */
import * as __paraglideRegistry from "../registry.js"


export const account_logout = /** @type {(inputs: Account_LogoutInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odhlásit se`)
};

export const account_logout_codes = /** @type {(inputs: Account_Logout_CodesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nové záložní kódy ještě nemáte uložené. Nejdřív si je uložte a potom se odhlaste.`)
};

export const account_menu = /** @type {(inputs: Account_MenuInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Účet`)
};

export const analytics_as_of = /** @type {(inputs: Analytics_As_OfInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Stav k ${i?.when}`)
};

export const analytics_metric = /** @type {(inputs: Analytics_MetricInputs) => LocalizedString} */ (i) => {
	if (i?.metric === "likes") return /** @type {LocalizedString} */ (`Líbí se mi`);
	if (i?.metric === "reposts") return /** @type {LocalizedString} */ (`Reposty`);
	if (i?.metric === "replies") return /** @type {LocalizedString} */ (`Odpovědi`);
	if (i?.metric === "quotes") return /** @type {LocalizedString} */ (`Citace`);
	if (i?.metric === "comments") return /** @type {LocalizedString} */ (`Komentáře`);
	if (i?.metric === "shares") return /** @type {LocalizedString} */ (`Sdílení`);
	if (i?.metric === "reactions") return /** @type {LocalizedString} */ (`Reakce`);
	if (i?.metric === "bookmarks") return /** @type {LocalizedString} */ (`Záložky`);
	if (i?.metric === "views") return /** @type {LocalizedString} */ (`Zobrazení`);
	if (i?.metric === "reach") return /** @type {LocalizedString} */ (`Dosah`);
	if (i?.metric === "saves") return /** @type {LocalizedString} */ (`Uložení`);
	if (i?.metric === "link_clicks") return /** @type {LocalizedString} */ (`Kliknutí na odkaz`);
	if (i?.metric === "watch_ms") return /** @type {LocalizedString} */ (`Doba sledování`);
	if (i?.metric === "avg_watch_ms") return /** @type {LocalizedString} */ (`Průměrná doba sledování`);
	return /** @type {LocalizedString} */ (`Metrika`)
};

export const analytics_missing = /** @type {(inputs: Analytics_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`—`)
};

export const analytics_not_reported = /** @type {(inputs: Analytics_Not_ReportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`neuvedeno`)
};

export const analytics_title = /** @type {(inputs: Analytics_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Statistiky`)
};

export const analytics_watch_late = /** @type {(inputs: Analytics_Watch_LateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`YouTube uvádí dobu sledování se zpožděním 2 až 3 dnů, takže v ní mohou chybět nejnovější zhlédnutí.`)
};

export const app_name = /** @type {(inputs: App_NameInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut`)
};

export const approval_approve = /** @type {(inputs: Approval_ApproveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schválit`)
};

export const approval_bound = /** @type {(inputs: Approval_BoundInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Na ${i?.when} (${i?.tz})`)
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

export const approval_error_waiting = /** @type {(inputs: Approval_Error_WaitingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek už čeká na schválení.`)
};

export const approval_not_approver = /** @type {(inputs: Approval_Not_ApproverInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V tomto pracovním prostoru nemůžete rozhodovat o schváleních.`)
};

export const approval_note_label = /** @type {(inputs: Approval_Note_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poznámka pro schvalovatele (nepovinné)`)
};

export const approval_outside_schedule = /** @type {(inputs: Approval_Outside_ScheduleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento čas je mimo schválený rozsah. Vyberte schválený čas, nebo požádejte o nové schválení.`)
};

export const approval_progress = /** @type {(inputs: Approval_ProgressInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.approved} z ${i?.count} potřebného schválení`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.approved} z ${i?.count} potřebných schválení`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.approved} z ${i?.count} potřebného schválení`);
	return /** @type {LocalizedString} */ (`${i?.approved} z ${i?.count} potřebných schválení`)
};

export const approval_reauth_body = /** @type {(inputs: Approval_Reauth_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K rozhodnutí o schválení je potřeba každých 12 hodin znovu zadat heslo.`)
};

export const approval_reauth_body_code = /** @type {(inputs: Approval_Reauth_Body_CodeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Potvrďte to heslem a kódem z ověřovací aplikace. Záložní kód tady neplatí.`)
};

export const approval_reauth_confirm = /** @type {(inputs: Approval_Reauth_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Potvrdit`)
};

export const approval_reauth_failed = /** @type {(inputs: Approval_Reauth_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nepovedlo se. Zkontrolujte heslo: po několika chybných pokusech vás odhlásíme.`)
};

export const approval_reauth_failed_code = /** @type {(inputs: Approval_Reauth_Failed_CodeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nepovedlo se. Zkontrolujte heslo i kód: po několika chybných pokusech vás odhlásíme.`)
};

export const approval_reauth_title = /** @type {(inputs: Approval_Reauth_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Potvrďte heslo`)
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

export const approval_schedule_approved = /** @type {(inputs: Approval_Schedule_ApprovedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Naplánovat podle schválení`)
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

export const best_times_engagements = /** @type {(inputs: Best_Times_EngagementsInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} příspěvek, asi ${i?.ratio}násobek interakcí podobných příspěvků v jiných časech`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} příspěvky, asi ${i?.ratio}násobek interakcí podobných příspěvků v jiných časech`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} příspěvku, asi ${i?.ratio}násobek interakcí podobných příspěvků v jiných časech`);
	return /** @type {LocalizedString} */ (`${i?.count} příspěvků, asi ${i?.ratio}násobek interakcí podobných příspěvků v jiných časech`)
};

export const best_times_missing = /** @type {(inputs: Best_Times_MissingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Započítané příspěvky: ${i?.posts} z ${i?.needed} potřebných. Příspěvek se počítá 180 dní, jakmile má čísla za první týden.`)
};

export const best_times_none = /** @type {(inputs: Best_Times_NoneInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} změřený příspěvek a zatím žádný čas jasně nevyniká. Je na to potřeba asi tři měsíce příspěvků, často více než 100.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} změřené příspěvky a zatím žádný čas jasně nevyniká. Je na to potřeba asi tři měsíce příspěvků, často více než 100.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} změřeného příspěvku a zatím žádný čas jasně nevyniká. Je na to potřeba asi tři měsíce příspěvků, často více než 100.`);
	return /** @type {LocalizedString} */ (`${i?.count} změřených příspěvků a zatím žádný čas jasně nevyniká. Je na to potřeba asi tři měsíce příspěvků, často více než 100.`)
};

export const best_times_title = /** @type {(inputs: Best_Times_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nejlepší časy ke zveřejnění`)
};

export const best_times_views = /** @type {(inputs: Best_Times_ViewsInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} příspěvek, asi ${i?.ratio}násobek zobrazení podobných příspěvků v jiných časech`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} příspěvky, asi ${i?.ratio}násobek zobrazení podobných příspěvků v jiných časech`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} příspěvku, asi ${i?.ratio}násobek zobrazení podobných příspěvků v jiných časech`);
	return /** @type {LocalizedString} */ (`${i?.count} příspěvků, asi ${i?.ratio}násobek zobrazení podobných příspěvků v jiných časech`)
};

export const brand_filter = /** @type {(inputs: Brand_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Filtrovat podle značky`)
};

export const brand_filter_all = /** @type {(inputs: Brand_Filter_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Všechny značky`)
};

export const brand_filter_gone = /** @type {(inputs: Brand_Filter_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vybraná značka`)
};

export const brand_none = /** @type {(inputs: Brand_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bez značky`)
};

export const calendar_title = /** @type {(inputs: Calendar_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kalendář`)
};

export const calendar_untitled = /** @type {(inputs: Calendar_UntitledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bez textu`)
};

export const calendar_view_day = /** @type {(inputs: Calendar_View_DayInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Den`)
};

export const change_wait = /** @type {(inputs: Change_WaitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Chvíli počkejte, změna se ještě ukládá.`)
};

export const channel_status_active = /** @type {(inputs: Channel_Status_ActiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Aktivní`)
};

export const channel_status_disabled = /** @type {(inputs: Channel_Status_DisabledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vypnutý`)
};

export const channel_status_disconnected = /** @type {(inputs: Channel_Status_DisconnectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odpojený`)
};

export const channel_status_needs_reauth = /** @type {(inputs: Channel_Status_Needs_ReauthInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Je třeba znovu připojit`)
};

export const channels_brand_archived = /** @type {(inputs: Channels_Brand_ArchivedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tato značka je archivovaná. Vyberte jinou.`)
};

export const channels_disconnect_discord = /** @type {(inputs: Channels_Disconnect_DiscordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Z kanálu na Discordu se tím odebere i webhook Kronautu.`)
};

export const channels_disconnect_discord_bot = /** @type {(inputs: Channels_Disconnect_Discord_BotInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bot Kronautu zůstane na serveru Discord, dokud ho neodeberete v nastavení serveru.`)
};

export const channels_disconnect_google = /** @type {(inputs: Channels_Disconnect_GoogleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tím se zruší i přístup Kronautu u Googlu. Ostatní kanály YouTube připojené přes stejný účet Google bude potřeba připojit znovu.`)
};

export const channels_disconnect_telegram = /** @type {(inputs: Channels_Disconnect_TelegramInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut na tento kanál jen zapomene. Pokud nechcete, aby bot dál zveřejňoval, odeberte ho v Telegramu ze správců kanálu.`)
};

export const channels_empty_title = /** @type {(inputs: Channels_Empty_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatím žádné kanály`)
};

export const channels_expires = /** @type {(inputs: Channels_ExpiresInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Přístup vyprší ${i?.date}`)
};

export const close = /** @type {(inputs: CloseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zavřít`)
};

export const compose_add_to_queue = /** @type {(inputs: Compose_Add_To_QueueInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přidat do fronty`)
};

export const compose_comment_near = /** @type {(inputs: Compose_Comment_NearInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`První komentář se blíží limitu pro ${i?.channels}.`)
};

export const compose_comment_too_long = /** @type {(inputs: Compose_Comment_Too_LongInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`První komentář je pro ${i?.channel} příliš dlouhý (${i?.count}/${i?.max})`)
};

export const compose_cover_issue_too_large = /** @type {(inputs: Compose_Cover_Issue_Too_LargeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: úvodní obrázek může mít nejvýš ${i?.max}.`)
};

export const compose_cover_issue_type = /** @type {(inputs: Compose_Cover_Issue_TypeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: formát úvodního obrázku tam nepřijmou. Použijte JPEG nebo okamžik z videa.`)
};

export const compose_date = /** @type {(inputs: Compose_DateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Datum`)
};

export const compose_duplicate_text = /** @type {(inputs: Compose_Duplicate_TextInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kanály ${i?.channels} by zveřejnily stejný text. Síť ${i?.network} zakazuje stejné příspěvky na více účtech, proto text pro každý kanál obměňte.`)
};

export const compose_error_conflict = /** @type {(inputs: Compose_Error_ConflictInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek se mezitím změnil. Zkuste to znovu.`)
};

export const compose_error_when_missing = /** @type {(inputs: Compose_Error_When_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyberte datum a čas.`)
};

export const compose_image_preview = /** @type {(inputs: Compose_Image_PreviewInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Náhled obrázku ${i?.position}`)
};

export const compose_image_remove = /** @type {(inputs: Compose_Image_RemoveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odebrat`)
};

export const compose_issue_comment_empty = /** @type {(inputs: Compose_Issue_Comment_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`První komentář je prázdný.`)
};

export const compose_issue_on_channel = /** @type {(inputs: Compose_Issue_On_ChannelInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.message}`)
};

export const compose_issue_reply_empty = /** @type {(inputs: Compose_Issue_Reply_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odpověď ${i?.position} je prázdná.`)
};

export const compose_limit_channel = /** @type {(inputs: Compose_Limit_ChannelInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel} (${i?.network})`)
};

export const compose_limit_forbidden = /** @type {(inputs: Compose_Limit_ForbiddenInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Pro ${i?.channel} text nesmí obsahovat ${i?.chars}`)
};

export const compose_limit_near = /** @type {(inputs: Compose_Limit_NearInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Text se blíží limitu pro ${i?.channels}.`)
};

export const compose_limit_too_long = /** @type {(inputs: Compose_Limit_Too_LongInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Pro ${i?.channel} je text příliš dlouhý (${i?.count}/${i?.max})`)
};

export const compose_limit_too_many_hashtags = /** @type {(inputs: Compose_Limit_Too_Many_HashtagsInputs) => LocalizedString} */ (i) => {
	const maxPlural = __paraglideRegistry.plural("cs", i?.max, {}, true);
	if (maxPlural === "one") return /** @type {LocalizedString} */ (`${i?.channel} dovoluje nejvýš ${i?.max} hashtag`);
	if (maxPlural === "few") return /** @type {LocalizedString} */ (`${i?.channel} dovoluje nejvýš ${i?.max} hashtagy`);
	if (maxPlural === "many") return /** @type {LocalizedString} */ (`${i?.channel} dovoluje nejvýš ${i?.max} hashtagu`);
	return /** @type {LocalizedString} */ (`${i?.channel} dovoluje nejvýš ${i?.max} hashtagů`)
};

export const compose_limit_too_many_links = /** @type {(inputs: Compose_Limit_Too_Many_LinksInputs) => LocalizedString} */ (i) => {
	const maxPlural = __paraglideRegistry.plural("cs", i?.max, {}, true);
	if (maxPlural === "one") return /** @type {LocalizedString} */ (`${i?.channel} dovoluje nejvýš ${i?.max} odkaz`);
	if (maxPlural === "few") return /** @type {LocalizedString} */ (`${i?.channel} dovoluje nejvýš ${i?.max} odkazy`);
	if (maxPlural === "many") return /** @type {LocalizedString} */ (`${i?.channel} dovoluje nejvýš ${i?.max} odkazu`);
	return /** @type {LocalizedString} */ (`${i?.channel} dovoluje nejvýš ${i?.max} odkazů`)
};

export const compose_limit_too_many_mentions = /** @type {(inputs: Compose_Limit_Too_Many_MentionsInputs) => LocalizedString} */ (i) => {
	const maxPlural = __paraglideRegistry.plural("cs", i?.max, {}, true);
	if (maxPlural === "one") return /** @type {LocalizedString} */ (`${i?.channel} dovoluje nejvýš ${i?.max} zmínku`);
	if (maxPlural === "few") return /** @type {LocalizedString} */ (`${i?.channel} dovoluje nejvýš ${i?.max} zmínky`);
	if (maxPlural === "many") return /** @type {LocalizedString} */ (`${i?.channel} dovoluje nejvýš ${i?.max} zmínky`);
	return /** @type {LocalizedString} */ (`${i?.channel} dovoluje nejvýš ${i?.max} zmínek`)
};

export const compose_limit_usage = /** @type {(inputs: Compose_Limit_UsageInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.network} ${i?.count}/${i?.max}`)
};

export const compose_preview_title = /** @type {(inputs: Compose_Preview_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Náhled`)
};

export const compose_publish_now = /** @type {(inputs: Compose_Publish_NowInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zveřejnit hned`)
};

export const compose_publishing = /** @type {(inputs: Compose_PublishingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zveřejňuje se…`)
};

export const compose_queue_empty = /** @type {(inputs: Compose_Queue_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kanál ${i?.channel} má prázdnou frontu.`)
};

export const compose_queue_next = /** @type {(inputs: Compose_Queue_NextInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.when} (${i?.tz})`)
};

export const compose_reply_near = /** @type {(inputs: Compose_Reply_NearInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odpověď ${i?.position} se blíží limitu pro ${i?.channels}.`)
};

export const compose_reply_too_long = /** @type {(inputs: Compose_Reply_Too_LongInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odpověď ${i?.position} je pro ${i?.channel} příliš dlouhá (${i?.count}/${i?.max})`)
};

export const compose_reply_too_many_links = /** @type {(inputs: Compose_Reply_Too_Many_LinksInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odpověď ${i?.position} obsahuje víc odkazů, než ${i?.channel} povoluje (${i?.max})`)
};

export const compose_request_approval = /** @type {(inputs: Compose_Request_ApprovalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Požádat o schválení`)
};

export const compose_requesting_approval = /** @type {(inputs: Compose_Requesting_ApprovalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odesílá se žádost…`)
};

export const compose_save_draft = /** @type {(inputs: Compose_Save_DraftInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uložit koncept`)
};

export const compose_saving_draft = /** @type {(inputs: Compose_Saving_DraftInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ukládá se…`)
};

export const compose_schedule = /** @type {(inputs: Compose_ScheduleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Naplánovat`)
};

export const compose_scheduling = /** @type {(inputs: Compose_SchedulingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Plánuje se…`)
};

export const compose_time = /** @type {(inputs: Compose_TimeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čas`)
};

export const compose_time_zone = /** @type {(inputs: Compose_Time_ZoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Časové pásmo: ${i?.tz}`)
};

export const compose_video_ai_failed = /** @type {(inputs: Compose_Video_Ai_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Označení AI se nepodařilo uložit.`)
};

export const compose_video_ai_saving = /** @type {(inputs: Compose_Video_Ai_SavingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ukládá se označení AI…`)
};

export const compose_video_error = /** @type {(inputs: Compose_Video_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video se nepodařilo nahrát.`)
};

export const compose_video_issue_aspect = /** @type {(inputs: Compose_Video_Issue_AspectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Poměr stran videa nevyhovuje kanálu ${i?.channel}.`)
};

export const compose_video_issue_frame_rate = /** @type {(inputs: Compose_Video_Issue_Frame_RateInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Snímková frekvence videa je vyšší, než dovoluje ${i?.channel} (${i?.max} fps).`)
};

export const compose_video_issue_kind = /** @type {(inputs: Compose_Video_Issue_KindInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel} u tohoto druhu příspěvku video nepřijímá.`)
};

export const compose_video_issue_metadata = /** @type {(inputs: Compose_Video_Issue_MetadataInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Pro ${i?.channel} se nepodařilo zjistit délku ani rozměry videa.`)
};

export const compose_video_issue_mime = /** @type {(inputs: Compose_Video_Issue_MimeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel} nepřijímá formát tohoto videa.`)
};

export const compose_video_issue_resolution = /** @type {(inputs: Compose_Video_Issue_ResolutionInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Rozlišení videa je vyšší, než dovoluje ${i?.channel}.`)
};

export const compose_video_issue_resolution_low = /** @type {(inputs: Compose_Video_Issue_Resolution_LowInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Rozlišení videa je nižší, než potřebuje ${i?.channel}.`)
};

export const compose_video_issue_too_large = /** @type {(inputs: Compose_Video_Issue_Too_LargeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Video je větší, než dovoluje ${i?.channel} (${i?.max}).`)
};

export const compose_video_issue_too_long = /** @type {(inputs: Compose_Video_Issue_Too_LongInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Video je delší, než dovoluje ${i?.channel} (${i?.max}).`)
};

export const compose_video_issue_too_short = /** @type {(inputs: Compose_Video_Issue_Too_ShortInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Video je kratší, než vyžaduje ${i?.channel} (${i?.min}).`)
};

export const compose_video_issue_total = /** @type {(inputs: Compose_Video_Issue_TotalInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Video a obrázky jsou dohromady větší, než dovoluje ${i?.channel} (${i?.max}).`)
};

export const compose_video_preview_card = /** @type {(inputs: Compose_Video_Preview_CardInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Náhled videa`)
};

export const compose_video_rejected_stream_missing = /** @type {(inputs: Compose_Video_Rejected_Stream_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Soubor neobsahuje obrazovou stopu.`)
};

export const compose_video_rejected_too_large = /** @type {(inputs: Compose_Video_Rejected_Too_LargeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Po převodu by video přesáhlo ${i?.max}.`)
};

export const compose_video_rejected_too_long = /** @type {(inputs: Compose_Video_Rejected_Too_LongInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Video je delší než ${i?.max}.`)
};

export const compose_video_rejected_too_short = /** @type {(inputs: Compose_Video_Rejected_Too_ShortInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Video je kratší než ${i?.min}.`)
};

export const compose_video_rejected_unreadable = /** @type {(inputs: Compose_Video_Rejected_UnreadableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video se nepodařilo načíst. Zkuste ho vyexportovat znovu.`)
};

export const compose_video_wait = /** @type {(inputs: Compose_Video_WaitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Počkejte, až se video zpracuje.`)
};

export const compose_when_title = /** @type {(inputs: Compose_When_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kdy`)
};

export const compose_x_cost = /** @type {(inputs: Compose_X_CostInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.channel}: 1 příspěvek, přibližně ${i?.cost} v kreditech X API`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.count} příspěvky, přibližně ${i?.cost} v kreditech X API`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.count} příspěvku, přibližně ${i?.cost} v kreditech X API`);
	return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.count} příspěvků, přibližně ${i?.cost} v kreditech X API`)
};

export const compose_x_cost_rates = /** @type {(inputs: Compose_X_Cost_RatesInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Ceny X API: ${i?.price} za příspěvek, ${i?.linkPrice} za příspěvek s odkazem.`)
};

export const cover_by_hand = /** @type {(inputs: Cover_By_HandInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Tento příspěvek se v síti ${i?.network} zveřejní ručně a úvodní obrázek se nastaví tam.`)
};

export const cover_part = /** @type {(inputs: Cover_PartInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Úvodní obrázek oříznutý na ${i?.ratio}`)
};

export const cover_parts = /** @type {(inputs: Cover_PartsInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Co z něj ukáže ${i?.network}:`)
};

export const cover_title = /** @type {(inputs: Cover_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Úvodní obrázek`)
};

export const cover_unavailable = /** @type {(inputs: Cover_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento obrázek nejde zobrazit.`)
};

export const cover_unused = /** @type {(inputs: Cover_UnusedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.network} dostane video bez tohoto úvodního obrázku.`)
};

export const destination_state_awaiting_manual = /** @type {(inputs: Destination_State_Awaiting_ManualInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čeká, až ho zveřejníte vy`)
};

export const destination_state_blocked = /** @type {(inputs: Destination_State_BlockedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zablokovaný`)
};

export const destination_state_canceled = /** @type {(inputs: Destination_State_CanceledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušený`)
};

export const destination_state_draft = /** @type {(inputs: Destination_State_DraftInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Koncept`)
};

export const destination_state_failed = /** @type {(inputs: Destination_State_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Selhal`)
};

export const destination_state_part_waiting = /** @type {(inputs: Destination_State_Part_WaitingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zveřejněný, další část teprve přijde`)
};

export const destination_state_published = /** @type {(inputs: Destination_State_PublishedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zveřejněný`)
};

export const destination_state_publishing = /** @type {(inputs: Destination_State_PublishingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zveřejňuje se`)
};

export const destination_state_retry_wait = /** @type {(inputs: Destination_State_Retry_WaitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čeká na další pokus`)
};

export const destination_state_scheduled = /** @type {(inputs: Destination_State_ScheduledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Naplánovaný`)
};

export const destination_state_unconfirmed = /** @type {(inputs: Destination_State_UnconfirmedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nepotvrzený`)
};

export const destination_state_verifying = /** @type {(inputs: Destination_State_VerifyingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ověřuje se`)
};

export const dialog_close = /** @type {(inputs: Dialog_CloseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zavřít`)
};

export const dismiss = /** @type {(inputs: DismissInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zavřít`)
};

export const duplicate_ack = /** @type {(inputs: Duplicate_AckInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Může se zveřejnit dvakrát`)
};

export const duplicate_body = /** @type {(inputs: Duplicate_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Síť ho možná už přijala. Když ho odešlete znovu, může se zveřejnit dvakrát.`)
};

export const duplicate_confirm = /** @type {(inputs: Duplicate_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přesto odeslat`)
};

export const duplicate_title = /** @type {(inputs: Duplicate_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek už možná je zveřejněný`)
};

export const error_approval_required = /** @type {(inputs: Error_Approval_RequiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nejdřív je potřeba schválení.`)
};

export const error_changed = /** @type {(inputs: Error_ChangedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Mezitím se to změnilo. Obnovte stránku a zkuste to znovu.`)
};

export const error_destination_live = /** @type {(inputs: Error_Destination_LiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Už je to zveřejněné nebo se to právě zveřejňuje, proto to nejde změnit.`)
};

export const error_forbidden = /** @type {(inputs: Error_ForbiddenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Požadavek byl zablokován. Obnovte stránku a zkuste to znovu.`)
};

export const error_generic = /** @type {(inputs: Error_GenericInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Něco se pokazilo. Zkuste to znovu.`)
};

export const error_in_use = /** @type {(inputs: Error_In_UseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ještě se to používá, proto to nejde odstranit.`)
};

export const error_invalid_credentials = /** @type {(inputs: Error_Invalid_CredentialsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`E-mail nebo heslo není správně.`)
};

export const error_invalid_request = /** @type {(inputs: Error_Invalid_RequestInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zkontrolujte vyplněná pole a zkuste to znovu.`)
};

export const error_limit_reached = /** @type {(inputs: Error_Limit_ReachedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Dosáhli jste limitu. Před přidáním další položky jednu odstraňte.`)
};

export const error_logout_failed = /** @type {(inputs: Error_Logout_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odhlášení se nepovedlo. Zkuste to znovu.`)
};

export const error_media_cleared = /** @type {(inputs: Error_Media_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Soubor byl po zveřejnění smazán. Pokud ho chcete použít, nahrajte ho znovu.`)
};

export const error_not_editable = /** @type {(inputs: Error_Not_EditableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Už to nejde změnit.`)
};

export const error_not_found = /** @type {(inputs: Error_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Už neexistuje. Obnovte stránku a uvidíte, co tam je teď.`)
};

export const error_rate_limited = /** @type {(inputs: Error_Rate_LimitedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příliš mnoho pokusů. Chvíli počkejte a zkuste to znovu.`)
};

export const error_too_large = /** @type {(inputs: Error_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Je to příliš velké.`)
};

export const error_try_again = /** @type {(inputs: Error_Try_AgainInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Neprošlo to. Zkuste to znovu.`)
};

export const error_unavailable = /** @type {(inputs: Error_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut je teď nedostupný. Zkuste to za chvíli.`)
};

export const error_unconfirmed = /** @type {(inputs: Error_UnconfirmedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nepotvrzeno. Možná se to uložilo; než něco změníte, zkontrolujte to.`)
};

export const error_unsupported_type = /** @type {(inputs: Error_Unsupported_TypeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento typ souboru není podporovaný.`)
};

export const factor_bar_hide = /** @type {(inputs: Factor_Bar_HideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skrýt na týden`)
};

export const factor_bar_text = /** @type {(inputs: Factor_Bar_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přidejte si druhý krok přihlášení`)
};

export const group_filter = /** @type {(inputs: Group_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Filtrovat podle skupiny`)
};

export const group_filter_all = /** @type {(inputs: Group_Filter_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Všechny skupiny`)
};

export const group_filter_gone = /** @type {(inputs: Group_Filter_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vybraná skupina`)
};

export const inbox_badge = /** @type {(inputs: Inbox_BadgeInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} položka čeká na řešení`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} položky čekají na řešení`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} položky čeká na řešení`);
	return /** @type {LocalizedString} */ (`${i?.count} položek čeká na řešení`)
};

export const inbox_badge_overflow = /** @type {(inputs: Inbox_Badge_OverflowInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.count}+`)
};

export const inbox_cancel = /** @type {(inputs: Inbox_CancelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušit`)
};

export const inbox_confirm_back = /** @type {(inputs: Inbox_Confirm_BackInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Teď ne`)
};

export const inbox_load_failed = /** @type {(inputs: Inbox_Load_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Seznam se nepodařilo načíst. Zkuste to znovu.`)
};

export const issue_alt_text_required = /** @type {(inputs: Issue_Alt_Text_RequiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tato síť vyžaduje alternativní text u každého obrázku.`)
};

export const issue_alt_text_too_long = /** @type {(inputs: Issue_Alt_Text_Too_LongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Alternativní text je pro tuto síť příliš dlouhý.`)
};

export const issue_aspect_out_of_range = /** @type {(inputs: Issue_Aspect_Out_Of_RangeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poměr stran obrázku tato síť nepovoluje.`)
};

export const issue_board_gone = /** @type {(inputs: Issue_Board_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tato nástěnka na Pinterestu už neexistuje nebo na ni Kronaut nemůže zveřejňovat. Znovu připojte kanál, aby se obnovil seznam nástěnek, a vyberte jinou nástěnku.`)
};

export const issue_business_account_required = /** @type {(inputs: Issue_Business_Account_RequiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pinterest dovoluje Kronautu zveřejňovat jen za firemní účty. Přepněte tento účet na Pinterestu na firemní a pak ho znovu připojte.`)
};

export const issue_cover_after_the_end = /** @type {(inputs: Issue_Cover_After_The_EndInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Okamžik pro úvodní obrázek je až za koncem videa. Vyberte jiný.`)
};

export const issue_cover_too_large = /** @type {(inputs: Issue_Cover_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Soubor úvodního obrázku je pro tuto síť příliš velký.`)
};

export const issue_cover_too_many_moments = /** @type {(inputs: Issue_Cover_Too_Many_MomentsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Najednou jste vybrali příliš mnoho různých okamžiků pro úvodní obrázky.`)
};

export const issue_cover_too_slow = /** @type {(inputs: Issue_Cover_Too_SlowInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Získání úvodního obrázku z videa trvalo příliš dlouho. Vyberte jiný okamžik, nebo nahrajte obrázek.`)
};

export const issue_cover_type_unsupported = /** @type {(inputs: Issue_Cover_Type_UnsupportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tato síť nepřijímá formát úvodního obrázku.`)
};

export const issue_cover_unreadable = /** @type {(inputs: Issue_Cover_UnreadableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento okamžik se z videa nepodařilo získat. Vyberte jiný, nebo nahrajte obrázek.`)
};

export const issue_credits_depleted = /** @type {(inputs: Issue_Credits_DepletedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaší aplikaci X došly kredity API, takže Kronaut nemůže zveřejňovat na žádný kanál X. Dokupte kredity v konzoli pro vývojáře X a pak příspěvek odešlete znovu.`)
};

export const issue_delay_needs_automatic = /** @type {(inputs: Issue_Delay_Needs_AutomaticInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek, který zveřejňujete ručně, nemůže mít odpověď ani první komentář se zpožděním.`)
};

export const issue_delay_not_allowed = /** @type {(inputs: Issue_Delay_Not_AllowedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hlavní příspěvek nemůže mít zpoždění.`)
};

export const issue_delays_too_long = /** @type {(inputs: Issue_Delays_Too_LongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zpoždění odpovědí a prvního komentáře mají dohromady víc než 24 hodin.`)
};

export const issue_duration_too_long = /** @type {(inputs: Issue_Duration_Too_LongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video je pro tuto síť příliš dlouhé.`)
};

export const issue_duration_too_short = /** @type {(inputs: Issue_Duration_Too_ShortInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video je pro tuto síť příliš krátké.`)
};

export const issue_file_too_large = /** @type {(inputs: Issue_File_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Soubor s obrázkem je příliš velký.`)
};

export const issue_forbidden_characters = /** @type {(inputs: Issue_Forbidden_CharactersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text obsahuje znaky, které tato síť nepovoluje.`)
};

export const issue_forum_channel_unsupported = /** @type {(inputs: Issue_Forum_Channel_UnsupportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut neumí zveřejňovat ve fórech ani v mediálních kanálech Discordu. Připojte textový kanál.`)
};

export const issue_frame_rate_too_high = /** @type {(inputs: Issue_Frame_Rate_Too_HighInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Snímková frekvence videa je pro tuto síť příliš vysoká.`)
};

export const issue_generic = /** @type {(inputs: Issue_GenericInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Něco se pokazilo. Víc řeknou technické podrobnosti.`)
};

export const issue_image_sides_too_long = /** @type {(inputs: Issue_Image_Sides_Too_LongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázek má pro tuto síť příliš velké rozměry. Zmenšete ho.`)
};

export const issue_image_too_narrow = /** @type {(inputs: Issue_Image_Too_NarrowInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázek je pro tuto síť příliš úzký.`)
};

export const issue_image_too_wide = /** @type {(inputs: Issue_Image_Too_WideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázek je pro tuto síť příliš široký.`)
};

export const issue_in_past = /** @type {(inputs: Issue_In_PastInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zvolený čas už uplynul. Vyberte pozdější.`)
};

export const issue_invalid_item_roles = /** @type {(inputs: Issue_Invalid_Item_RolesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Části příspěvku jsou v pořadí, které se nedá zveřejnit.`)
};

export const issue_invalid_repeat = /** @type {(inputs: Issue_Invalid_RepeatInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Toto nastavení opakování není podporováno.`)
};

export const issue_invalid_time_zone = /** @type {(inputs: Issue_Invalid_Time_ZoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Časové pásmo se nepodařilo rozpoznat.`)
};

export const issue_item_empty = /** @type {(inputs: Issue_Item_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Část příspěvku je prázdná. Něco do ní napište, nebo ji odstraňte.`)
};

export const issue_media_cleared = /** @type {(inputs: Issue_Media_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video bylo po zveřejnění smazáno. Pokud chcete příspěvek zveřejnit, přidejte ho znovu.`)
};

export const issue_media_kind_unsupported = /** @type {(inputs: Issue_Media_Kind_UnsupportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento typ příspěvku tento druh souboru nepřijímá.`)
};

export const issue_media_metadata_missing = /** @type {(inputs: Issue_Media_Metadata_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Rozměry nebo délku souboru se nepodařilo zjistit. Nahrajte ho znovu.`)
};

export const issue_media_not_allowed = /** @type {(inputs: Issue_Media_Not_AllowedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento typ příspěvku nemůže obsahovat obrázky.`)
};

export const issue_media_repeated = /** @type {(inputs: Issue_Media_RepeatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stejný soubor je v příspěvku víckrát. Tato síť přijme každý soubor jen jednou.`)
};

export const issue_media_total_too_large = /** @type {(inputs: Issue_Media_Total_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Soubory jsou pro tuto síť dohromady příliš velké.`)
};

export const issue_mime_unsupported = /** @type {(inputs: Issue_Mime_UnsupportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tato síť tento formát obrázku nepřijímá.`)
};

export const issue_missing_access = /** @type {(inputs: Issue_Missing_AccessInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bot Kronautu tento kanál Discordu nevidí. Udělte mu tam oprávnění View Channel nebo kanál připojte znovu.`)
};

export const issue_missing_permissions = /** @type {(inputs: Issue_Missing_PermissionsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Botovi Kronautu v tomto kanálu Discordu chybí oprávnění. Udělte mu tam View Channel, Send Messages a Attach Files a zkuste to znovu.`)
};

export const issue_mixed_media_unsupported = /** @type {(inputs: Issue_Mixed_Media_UnsupportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tato síť nedovoluje obrázky a video v jednom příspěvku.`)
};

export const issue_no_items = /** @type {(inputs: Issue_No_ItemsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek nemá žádný obsah.`)
};

export const issue_not_ready = /** @type {(inputs: Issue_Not_ReadyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázek se ještě zpracovává. Zkuste to za chvíli.`)
};

export const issue_post_type_unavailable = /** @type {(inputs: Issue_Post_Type_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento typ příspěvku není pro kanál k dispozici.`)
};

export const issue_provider_unavailable = /** @type {(inputs: Issue_Provider_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tato síť teď na tomto serveru není k dispozici.`)
};

export const issue_queue_empty = /** @type {(inputs: Issue_Queue_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Fronta kanálu je prázdná.`)
};

export const issue_queue_full = /** @type {(inputs: Issue_Queue_FullInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ve frontě není v příštích 8 týdnech volný termín.`)
};

export const issue_repeat_blocked = /** @type {(inputs: Issue_Repeat_BlockedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Síť tohoto kanálu nepovoluje zveřejnit tentýž příspěvek znovu, proto ho nelze opakovat.`)
};

export const issue_repeat_manual_only = /** @type {(inputs: Issue_Repeat_Manual_OnlyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na tomto kanálu musí každý příspěvek vybrat člověk, proto ho nelze opakovat.`)
};

export const issue_resolution_too_high = /** @type {(inputs: Issue_Resolution_Too_HighInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Rozlišení videa je pro tuto síť příliš vysoké.`)
};

export const issue_resolution_too_low = /** @type {(inputs: Issue_Resolution_Too_LowInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Rozlišení videa je pro tuto síť příliš nízké.`)
};

export const issue_rest_too_late = /** @type {(inputs: Issue_Rest_Too_LateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schválení platí pro zbytek jen 7 dní od zveřejnění příspěvku. Zrušte zbytek a napište ho ručně.`)
};

export const issue_setting_required = /** @type {(inputs: Issue_Setting_RequiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Chybí povinné nastavení pro tuto síť.`)
};

export const issue_tag_unknown = /** @type {(inputs: Issue_Tag_UnknownInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento štítek už neexistuje. Odeberte ho a uložte znovu.`)
};

export const issue_text_too_long = /** @type {(inputs: Issue_Text_Too_LongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text je pro tuto síť příliš dlouhý.`)
};

export const issue_too_few_media = /** @type {(inputs: Issue_Too_Few_MediaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento typ příspěvku potřebuje v této síti víc obrázků.`)
};

export const issue_too_large = /** @type {(inputs: Issue_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek je příliš velký.`)
};

export const issue_too_many_hashtags = /** @type {(inputs: Issue_Too_Many_HashtagsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text obsahuje na tuto síť příliš mnoho hashtagů.`)
};

export const issue_too_many_links = /** @type {(inputs: Issue_Too_Many_LinksInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text obsahuje na tuto síť příliš mnoho odkazů.`)
};

export const issue_too_many_media = /** @type {(inputs: Issue_Too_Many_MediaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázků je na tuto síť příliš mnoho.`)
};

export const issue_too_many_mentions = /** @type {(inputs: Issue_Too_Many_MentionsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text obsahuje na tuto síť příliš mnoho zmínek.`)
};

export const issue_too_many_videos = /** @type {(inputs: Issue_Too_Many_VideosInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Videí je na tuto síť příliš mnoho.`)
};

export const issue_unknown_post_type = /** @type {(inputs: Issue_Unknown_Post_TypeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento typ příspěvku síť nezná.`)
};

export const loading = /** @type {(inputs: LoadingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Načítá se…`)
};

export const locale_cs = /** @type {(inputs: Locale_CsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čeština`)
};

export const locale_en = /** @type {(inputs: Locale_EnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`English`)
};

export const locale_label = /** @type {(inputs: Locale_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jazyk`)
};

export const locale_save_failed = /** @type {(inputs: Locale_Save_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jazyk se neuložil. Zkuste to znovu.`)
};

export const locale_sk = /** @type {(inputs: Locale_SkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Slovenčina`)
};

export const login_changes_unsure = /** @type {(inputs: Login_Changes_UnsureInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Během změny hesla a druhého kroku jste byli odhlášeni, takže obě změny už možná platí. Přihlaste se novým heslem, a pokud to nepůjde, starým. Potom se podívejte do nastavení v části Účet. Pokud tam máte druhý krok nastavený, vytvořte si nové záložní kódy, protože ty staré už nemusí fungovat.`)
};

export const login_code_app_hint = /** @type {(inputs: Login_Code_App_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Otevřete ověřovací aplikaci a zadejte šestimístný kód pro Kronaut.`)
};

export const login_code_app_off = /** @type {(inputs: Login_Code_App_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kódy z ověřovací aplikace jsou po mnoha chybných pokusech vypnuté. Znovu je zapnete přihlášením se záložním kódem.`)
};

export const login_code_app_off_session = /** @type {(inputs: Login_Code_App_Off_SessionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kódy z ověřovací aplikace jsou po mnoha chybných pokusech vypnuté. Odhlaste se a přihlaste se záložním kódem, tím je znovu zapnete.`)
};

export const login_code_back = /** @type {(inputs: Login_Code_BackInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zpět k heslu`)
};

export const login_code_expired = /** @type {(inputs: Login_Code_ExpiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čas na přihlášení vypršel. Zadejte heslo znovu.`)
};

export const login_code_incorrect = /** @type {(inputs: Login_Code_IncorrectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tenhle kód nesedí. Zadejte ten, který aplikace ukazuje teď.`)
};

export const login_code_label = /** @type {(inputs: Login_Code_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kód z ověřovací aplikace`)
};

export const login_code_none = /** @type {(inputs: Login_Code_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kódem se teď přihlásit nejde. Požádejte o pomoc toho, kdo tento Kronaut provozuje.`)
};

export const login_code_passkey_only = /** @type {(inputs: Login_Code_Passkey_OnlyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kódem se do tohoto účtu teď přihlásit nedá. Použijte přístupový klíč.`)
};

export const login_code_recovery_hint = /** @type {(inputs: Login_Code_Recovery_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zadejte jeden ze záložních kódů, které jste si uložili. Každý platí jen jednou.`)
};

export const login_code_recovery_incorrect = /** @type {(inputs: Login_Code_Recovery_IncorrectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tenhle záložní kód nesedí. Zkontrolujte ho, nebo použijte jiný.`)
};

export const login_code_recovery_label = /** @type {(inputs: Login_Code_Recovery_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Záložní kód`)
};

export const login_code_title = /** @type {(inputs: Login_Code_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zadejte kód`)
};

export const login_code_use_app = /** @type {(inputs: Login_Code_Use_AppInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Použít ověřovací aplikaci`)
};

export const login_code_use_recovery = /** @type {(inputs: Login_Code_Use_RecoveryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Použít záložní kód`)
};

export const login_email = /** @type {(inputs: Login_EmailInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`E-mail`)
};

export const login_factor_unsure = /** @type {(inputs: Login_Factor_UnsureInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Během změny druhého kroku jste byli odhlášeni, takže změna už možná platí. Přihlaste se znovu a podívejte se do nastavení v části Účet. Pokud tam máte druhý krok nastavený, vytvořte si nové záložní kódy, protože ty staré už nemusí fungovat.`)
};

export const login_new_here = /** @type {(inputs: Login_New_HereInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jste tu poprvé? Nastavte si účet`)
};

export const login_or = /** @type {(inputs: Login_OrInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`nebo`)
};

export const login_passkey = /** @type {(inputs: Login_PasskeyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přihlásit se přístupovým klíčem`)
};

export const login_passkey_failed = /** @type {(inputs: Login_Passkey_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přístupový klíč nezabral. Zkuste to znovu nebo se přihlaste jinak.`)
};

export const login_password = /** @type {(inputs: Login_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Heslo`)
};

export const login_password_set = /** @type {(inputs: Login_Password_SetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Heslo je nastavené. Teď se s ním můžete přihlásit.`)
};

export const login_password_unsure = /** @type {(inputs: Login_Password_UnsureInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Během ukládání nového hesla jste byli odhlášeni, takže nové heslo už možná platí. Přihlaste se novým heslem. Pokud to nepůjde, použijte staré.`)
};

export const login_session_expired = /** @type {(inputs: Login_Session_ExpiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Platnost přihlášení vypršela. Přihlaste se znovu.`)
};

export const login_submit = /** @type {(inputs: Login_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přihlásit se`)
};

export const login_submitting = /** @type {(inputs: Login_SubmittingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přihlašujeme vás…`)
};

export const login_subtitle = /** @type {(inputs: Login_SubtitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Plánujte a publikujte příspěvky z jednoho místa.`)
};

export const login_title = /** @type {(inputs: Login_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přihlášení`)
};

export const media_download = /** @type {(inputs: Media_DownloadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stáhnout`)
};

export const media_download_failed = /** @type {(inputs: Media_Download_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Soubor se nepodařilo stáhnout. Zkuste to znovu.`)
};

export const media_download_slow = /** @type {(inputs: Media_Download_SlowInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Trvá to déle než obvykle. Stahování se spustí samo.`)
};

export const nav_channels = /** @type {(inputs: Nav_ChannelsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanály`)
};

export const nav_inbox = /** @type {(inputs: Nav_InboxInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K řešení`)
};

export const nav_label = /** @type {(inputs: Nav_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hlavní navigace`)
};

export const nav_media = /** @type {(inputs: Nav_MediaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Média`)
};

export const no_workspace_account = /** @type {(inputs: No_Workspace_AccountInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastavení účtu`)
};

export const no_workspace_body = /** @type {(inputs: No_Workspace_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nejste členem žádného otevřeného prostoru. Pokud vlastníte prostor zavřený za posledních 7 dní, jeho smazání můžete zrušit v nastavení účtu.`)
};

export const no_workspace_title = /** @type {(inputs: No_Workspace_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nemáte otevřený pracovní prostor`)
};

export const not_found_back = /** @type {(inputs: Not_Found_BackInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přejít na úvodní stránku`)
};

export const not_found_title = /** @type {(inputs: Not_Found_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stránka nenalezena`)
};

export const notification_approval_requested = /** @type {(inputs: Notification_Approval_RequestedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek čeká na vaše schválení`)
};

export const notification_approved = /** @type {(inputs: Notification_ApprovedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Váš příspěvek byl schválen`)
};

export const notification_awaiting_manual = /** @type {(inputs: Notification_Awaiting_ManualInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Příspěvek čeká, až ho zveřejníte v kanálu ${i?.account}`)
};

export const notification_expiring = /** @type {(inputs: Notification_ExpiringInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kanál ${i?.account} bude brzy potřeba znovu připojit`)
};

export const notification_failed = /** @type {(inputs: Notification_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Příspěvek se nepodařilo zveřejnit v kanálu ${i?.account}`)
};

export const notification_generic = /** @type {(inputs: Notification_GenericInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Něco vyžaduje vaši pozornost`)
};

export const notification_needs_reauth = /** @type {(inputs: Notification_Needs_ReauthInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kanál ${i?.account} je potřeba znovu připojit`)
};

export const notification_rejected = /** @type {(inputs: Notification_RejectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Váš příspěvek byl zamítnut`)
};

export const notification_rest_stopped = /** @type {(inputs: Notification_Rest_StoppedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Příspěvek v kanálu ${i?.account} je zveřejněný, ale odesílání jeho dalších odpovědí nebo komentáře se zastavilo`)
};

export const notification_review_approved = /** @type {(inputs: Notification_Review_ApprovedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Recenzent schválil příspěvek pro kanál ${i?.account}`)
};

export const notification_review_changes_requested = /** @type {(inputs: Notification_Review_Changes_RequestedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Recenzent žádá úpravy příspěvku pro kanál ${i?.account}`)
};

export const notification_review_commented = /** @type {(inputs: Notification_Review_CommentedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Recenzent přidal komentář k příspěvku pro kanál ${i?.account}`)
};

export const notification_review_rejected = /** @type {(inputs: Notification_Review_RejectedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Recenzent zamítl příspěvek pro kanál ${i?.account}`)
};

export const notification_standing_agent_ended = /** @type {(inputs: Notification_Standing_Agent_EndedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Připojení aplikace s trvalým schválením pro kanál ${i?.account} skončilo, takže její příspěvky tam znovu potřebují schválení`)
};

export const notification_standing_revoked = /** @type {(inputs: Notification_Standing_RevokedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Trvalé schválení pro kanál ${i?.account} bylo zrušeno`)
};

export const notification_standing_used = /** @type {(inputs: Notification_Standing_UsedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Agent naplánoval příspěvek do kanálu ${i?.account} na základě vašeho trvalého schválení`)
};

export const notification_standing_voided = /** @type {(inputs: Notification_Standing_VoidedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Příspěvek pro kanál ${i?.account} ztratil trvalé schválení a nevyjde, dokud ho někdo znovu nenaplánuje`)
};

export const notification_unconfirmed = /** @type {(inputs: Notification_UnconfirmedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Není jisté, zda se příspěvek zveřejnil v kanálu ${i?.account}`)
};

export const notifications_button = /** @type {(inputs: Notifications_ButtonInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Oznámení, ${i?.count} nepřečtené`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Oznámení, ${i?.count} nepřečtená`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Oznámení, ${i?.count} nepřečteného`);
	return /** @type {LocalizedString} */ (`Oznámení, ${i?.count} nepřečtených`)
};

export const notifications_empty = /** @type {(inputs: Notifications_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Máte vše vyřízeno`)
};

export const notifications_mark_all = /** @type {(inputs: Notifications_Mark_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Označit vše jako přečtené`)
};

export const notifications_mark_failed = /** @type {(inputs: Notifications_Mark_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Oznámení se nepodařilo označit jako přečtená. Zkuste to znovu.`)
};

export const notifications_older = /** @type {(inputs: Notifications_OlderInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Starší nepřečtená oznámení najdete v sekci K řešení.`)
};

export const notifications_title = /** @type {(inputs: Notifications_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Oznámení`)
};

export const notifications_unread = /** @type {(inputs: Notifications_UnreadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nepřečtené`)
};

export const page_failed = /** @type {(inputs: Page_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stránku se nepodařilo načíst.`)
};

export const page_reload = /** @type {(inputs: Page_ReloadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Načíst znovu`)
};

export const password_min_length = /** @type {(inputs: Password_Min_LengthInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Heslo musí mít alespoň ${i?.count} znak.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Heslo musí mít alespoň ${i?.count} znaky.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Heslo musí mít alespoň ${i?.count} znaku.`);
	return /** @type {LocalizedString} */ (`Heslo musí mít alespoň ${i?.count} znaků.`)
};

export const password_too_long = /** @type {(inputs: Password_Too_LongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Heslo je příliš dlouhé.`)
};

export const password_unchanged = /** @type {(inputs: Password_UnchangedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tohle je vaše současné heslo. Zvolte si jiné.`)
};

export const post_action_delete = /** @type {(inputs: Post_Action_DeleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Smazat`)
};

export const post_action_duplicate = /** @type {(inputs: Post_Action_DuplicateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Duplikovat`)
};

export const post_action_edit = /** @type {(inputs: Post_Action_EditInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Upravit`)
};

export const post_action_stats = /** @type {(inputs: Post_Action_StatsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Statistiky`)
};

export const post_delete_body = /** @type {(inputs: Post_Delete_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zmizí z kalendáře i ze všech seznamů a nejde obnovit. Jeho data se po 30 dnech natrvalo vymažou. Naplánované kanály se zruší.`)
};

export const post_delete_confirm = /** @type {(inputs: Post_Delete_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Smazat příspěvek`)
};

export const post_delete_forbidden = /** @type {(inputs: Post_Delete_ForbiddenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše role nemůže zrušit čekající kanály tohoto příspěvku, takže ho nemůžete smazat. Požádejte editora nebo administrátora.`)
};

export const post_delete_keep = /** @type {(inputs: Post_Delete_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ponechat`)
};

export const post_delete_live = /** @type {(inputs: Post_Delete_LiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek se právě zveřejňuje nebo ještě má odeslat další části. Zkuste to znovu, až se dokončí, nebo nejdřív zrušte zbytek.`)
};

export const post_delete_published = /** @type {(inputs: Post_Delete_PublishedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Na síti zůstává zveřejněný (${i?.count} kanál). Smazáním zmizí jen z Kronautu, ne ze sítě.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Na síti zůstává zveřejněný (${i?.count} kanály). Smazáním zmizí jen z Kronautu, ne ze sítě.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Na síti zůstává zveřejněný (${i?.count} kanálu). Smazáním zmizí jen z Kronautu, ne ze sítě.`);
	return /** @type {LocalizedString} */ (`Na síti zůstává zveřejněný (${i?.count} kanálů). Smazáním zmizí jen z Kronautu, ne ze sítě.`)
};

export const post_delete_title = /** @type {(inputs: Post_Delete_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Smazat tento příspěvek?`)
};

export const post_delete_unconfirmed = /** @type {(inputs: Post_Delete_UnconfirmedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Na síti už může být zveřejněný (${i?.count} kanál), Kronaut to nedokázal ověřit. Smazání ho ze sítě neodstraní.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Na síti už může být zveřejněný (${i?.count} kanály), Kronaut to nedokázal ověřit. Smazání ho ze sítě neodstraní.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Na síti už může být zveřejněný (${i?.count} kanálu), Kronaut to nedokázal ověřit. Smazání ho ze sítě neodstraní.`);
	return /** @type {LocalizedString} */ (`Na síti už může být zveřejněný (${i?.count} kanálů), Kronaut to nedokázal ověřit. Smazání ho ze sítě neodstraní.`)
};

export const post_deleted = /** @type {(inputs: Post_DeletedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek je smazaný.`)
};

export const post_destinations_title = /** @type {(inputs: Post_Destinations_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanály`)
};

export const post_discard_body = /** @type {(inputs: Post_Discard_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`To, co jste zatím napsali, se neuloží.`)
};

export const post_discard_confirm = /** @type {(inputs: Post_Discard_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zahodit`)
};

export const post_discard_keep = /** @type {(inputs: Post_Discard_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokračovat v úpravách`)
};

export const post_discard_title = /** @type {(inputs: Post_Discard_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zahodit tento příspěvek?`)
};

export const post_edit_title = /** @type {(inputs: Post_Edit_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Úprava příspěvku`)
};

export const post_images = /** @type {(inputs: Post_ImagesInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} obrázek`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} obrázky`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} obrázku`);
	return /** @type {LocalizedString} */ (`${i?.count} obrázků`)
};

export const post_new_title = /** @type {(inputs: Post_New_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nový příspěvek`)
};

export const post_not_found = /** @type {(inputs: Post_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek se nepodařilo načíst.`)
};

export const post_preview_empty = /** @type {(inputs: Post_Preview_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pro tyto kanály není náhled k dispozici.`)
};

export const post_preview_title = /** @type {(inputs: Post_Preview_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Náhled příspěvku`)
};

export const post_scheduled_at = /** @type {(inputs: Post_Scheduled_AtInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Termín: ${i?.when}`)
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

export const post_summary_canceled = /** @type {(inputs: Post_Summary_CanceledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušený`)
};

export const post_summary_completed_all = /** @type {(inputs: Post_Summary_Completed_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zveřejněný`)
};

export const post_summary_completed_failed = /** @type {(inputs: Post_Summary_Completed_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nezveřejněný`)
};

export const post_summary_completed_partial = /** @type {(inputs: Post_Summary_Completed_PartialInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Částečně zveřejněný`)
};

export const post_summary_draft = /** @type {(inputs: Post_Summary_DraftInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Koncept`)
};

export const post_summary_in_progress = /** @type {(inputs: Post_Summary_In_ProgressInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zveřejňuje se`)
};

export const post_summary_in_review = /** @type {(inputs: Post_Summary_In_ReviewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čeká na schválení`)
};

export const post_summary_needs_action = /** @type {(inputs: Post_Summary_Needs_ActionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyžaduje zásah`)
};

export const post_summary_scheduled = /** @type {(inputs: Post_Summary_ScheduledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Naplánovaný`)
};

export const post_title = /** @type {(inputs: Post_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek`)
};

export const post_view = /** @type {(inputs: Post_ViewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobrazit příspěvek`)
};

export const post_view_on = /** @type {(inputs: Post_View_OnInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Zobrazit na síti ${i?.network}`)
};

export const provider_bluesky = /** @type {(inputs: Provider_BlueskyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bluesky`)
};

export const provider_discord = /** @type {(inputs: Provider_DiscordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Discord`)
};

export const provider_discord_bot = /** @type {(inputs: Provider_Discord_BotInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Discord (bot)`)
};

export const provider_facebook = /** @type {(inputs: Provider_FacebookInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Facebook`)
};

export const provider_instagram = /** @type {(inputs: Provider_InstagramInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Instagram`)
};

export const provider_linkedin = /** @type {(inputs: Provider_LinkedinInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`LinkedIn`)
};

export const provider_mastodon = /** @type {(inputs: Provider_MastodonInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Mastodon`)
};

export const provider_pinterest = /** @type {(inputs: Provider_PinterestInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pinterest`)
};

export const provider_telegram = /** @type {(inputs: Provider_TelegramInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Telegram`)
};

export const provider_threads = /** @type {(inputs: Provider_ThreadsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Threads`)
};

export const provider_tiktok = /** @type {(inputs: Provider_TiktokInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`TikTok`)
};

export const provider_x_com = /** @type {(inputs: Provider_X_ComInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`X`)
};

export const provider_youtube = /** @type {(inputs: Provider_YoutubeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`YouTube`)
};

export const queue_zone = /** @type {(inputs: Queue_ZoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Časové pásmo`)
};

export const reason_account_disabled = /** @type {(inputs: Reason_Account_DisabledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanál je vypnutý.`)
};

export const reason_account_disconnected = /** @type {(inputs: Reason_Account_DisconnectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanál je odpojený.`)
};

export const reason_account_needs_reauth = /** @type {(inputs: Reason_Account_Needs_ReauthInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanál je potřeba znovu připojit.`)
};

export const reason_account_out_of_scope = /** @type {(inputs: Reason_Account_Out_Of_ScopeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K tomuto kanálu už nemáte přístup.`)
};

export const reason_ambiguous_response = /** @type {(inputs: Reason_Ambiguous_ResponseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odpověď sítě nebyla jasná. Příspěvek už možná je zveřejněný.`)
};

export const reason_app_credentials_invalid = /** @type {(inputs: Reason_App_Credentials_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tato síť není na tomto serveru správně nastavená. Obraťte se na správce serveru.`)
};

export const reason_async_give_up = /** @type {(inputs: Reason_Async_Give_UpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Síť zveřejňování nedokončila.`)
};

export const reason_attempts_exhausted = /** @type {(inputs: Reason_Attempts_ExhaustedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nepovedlo se to ani po několika pokusech.`)
};

export const reason_entitlement_exceeded = /** @type {(inputs: Reason_Entitlement_ExceededInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Dosáhli jste limitu svého tarifu.`)
};

export const reason_generic = /** @type {(inputs: Reason_GenericInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyžaduje to vaši pozornost.`)
};

export const reason_interrupted_after_send = /** @type {(inputs: Reason_Interrupted_After_SendInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odesílání se přerušilo, když už příspěvek odešel. Možná je zveřejněný.`)
};

export const reason_late_window_exceeded = /** @type {(inputs: Reason_Late_Window_ExceededInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na odeslání už bylo pozdě.`)
};

export const reason_media_processing_timeout = /** @type {(inputs: Reason_Media_Processing_TimeoutInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Síť zpracovávala obrázky příliš dlouho.`)
};

export const reason_permanent_error = /** @type {(inputs: Reason_Permanent_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Síť příspěvek odmítla.`)
};

export const reason_policy_denied = /** @type {(inputs: Reason_Policy_DeniedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pravidla pracovního prostoru to nedovolují.`)
};

export const reason_rate_limit_beyond_deadline = /** @type {(inputs: Reason_Rate_Limit_Beyond_DeadlineInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Omezení sítě trvalo déle, než se dalo čekat.`)
};

export const reason_refresh_token_lost = /** @type {(inputs: Reason_Refresh_Token_LostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přihlášení kanálu se ztratilo. Připojte ho znovu.`)
};

export const reason_restore_quarantine = /** @type {(inputs: Reason_Restore_QuarantineInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Po obnovení ze zálohy byl pozdržen. Před odesláním ho zkontrolujte.`)
};

export const reason_thread_incomplete = /** @type {(inputs: Reason_Thread_IncompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hlavní příspěvek je zveřejněný, jenže navazující odpověď nebo komentář se nepodařilo odeslat.`)
};

export const reason_verify_inconclusive = /** @type {(inputs: Reason_Verify_InconclusiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nepodařilo se ověřit, jestli je příspěvek zveřejněný.`)
};

export const reason_verify_window_elapsed = /** @type {(inputs: Reason_Verify_Window_ElapsedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ověřování trvalo příliš dlouho. Příspěvek už možná je zveřejněný.`)
};

export const reauth_passkey_body = /** @type {(inputs: Reauth_Passkey_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Použijte přístupový klíč: stačí otisk prstu, obličej nebo PIN zařízení.`)
};

export const reauth_passkey_confirm = /** @type {(inputs: Reauth_Passkey_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Potvrdit přístupovým klíčem`)
};

export const reauth_passkey_failed = /** @type {(inputs: Reauth_Passkey_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`S přístupovým klíčem se to nepovedlo. Zkuste to znovu.`)
};

export const reauth_passkey_stale = /** @type {(inputs: Reauth_Passkey_StaleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše přístupové klíče vznikly pro jinou adresu a tady nefungují. Odhlaste se a přihlaste se záložním kódem.`)
};

export const reauth_passkey_stale_set_up = /** @type {(inputs: Reauth_Passkey_Stale_Set_UpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše přístupové klíče vznikly pro jinou adresu a tady nefungují. Přihlásili jste se záložním kódem, takže si teď můžete nastavit nový druhý krok přihlášení.`)
};

export const reauth_passkey_title = /** @type {(inputs: Reauth_Passkey_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Potvrďte, že jste to vy`)
};

export const reauth_set_up = /** @type {(inputs: Reauth_Set_UpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastavit`)
};

export const reauth_use_passkey = /** @type {(inputs: Reauth_Use_PasskeyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Použít přístupový klíč`)
};

export const reauth_use_password = /** @type {(inputs: Reauth_Use_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Použít heslo a kód`)
};

export const repeat_after = /** @type {(inputs: Repeat_AfterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Po počtu příspěvků`)
};

export const repeat_daily = /** @type {(inputs: Repeat_DailyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Každý den`)
};

export const repeat_ends = /** @type {(inputs: Repeat_EndsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Konec`)
};

export const repeat_every = /** @type {(inputs: Repeat_EveryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Interval`)
};

export const repeat_label = /** @type {(inputs: Repeat_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Opakování`)
};

export const repeat_monthly = /** @type {(inputs: Repeat_MonthlyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Každý měsíc`)
};

export const repeat_never = /** @type {(inputs: Repeat_NeverInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nikdy`)
};

export const repeat_on = /** @type {(inputs: Repeat_OnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K datu`)
};

export const repeat_warning = /** @type {(inputs: Repeat_WarningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Některé sítě odmítnou stejný text opakovaný do týdne. Text obměňujte.`)
};

export const repeat_weekly = /** @type {(inputs: Repeat_WeeklyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Každý týden`)
};

export const reset_confirm = /** @type {(inputs: Reset_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zopakujte heslo`)
};

export const reset_invalid_link = /** @type {(inputs: Reset_Invalid_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz je neplatný nebo mu vypršela platnost. Požádejte o nový.`)
};

export const reset_mismatch = /** @type {(inputs: Reset_MismatchInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hesla se neshodují.`)
};

export const reset_missing_token = /** @type {(inputs: Reset_Missing_TokenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Otevřete tuto stránku přes odkaz, který jste dostali.`)
};

export const reset_password = /** @type {(inputs: Reset_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nové heslo`)
};

export const reset_submit = /** @type {(inputs: Reset_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastavit heslo`)
};

export const reset_submitting = /** @type {(inputs: Reset_SubmittingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ukládá se…`)
};

export const reset_subtitle = /** @type {(inputs: Reset_SubtitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zvolte si heslo k účtu v Kronautu.`)
};

export const reset_title = /** @type {(inputs: Reset_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastavte si heslo`)
};

export const restore_pause_notice = /** @type {(inputs: Restore_Pause_NoticeInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Po obnově je pozastavená ${i?.count} položka mezi API klíči, agenty, trvalými schváleními a webhooky. Dokud ji nepotvrdíte, nic nedělá.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Po obnově jsou pozastavené ${i?.count} položky mezi API klíči, agenty, trvalými schváleními a webhooky. Dokud je nepotvrdíte, nic nedělají.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Po obnově je pozastaveno ${i?.count} položky mezi API klíči, agenty, trvalými schváleními a webhooky. Dokud je nepotvrdíte, nic nedělají.`);
	return /** @type {LocalizedString} */ (`Po obnově je pozastaveno ${i?.count} položek mezi API klíči, agenty, trvalými schváleními a webhooky. Dokud je nepotvrdíte, nic nedělají.`)
};

export const restore_pause_review = /** @type {(inputs: Restore_Pause_ReviewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zkontrolovat`)
};

export const series_count = /** @type {(inputs: Series_CountInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Končí po ${i?.count} příspěvku`);
	return /** @type {LocalizedString} */ (`Končí po ${i?.count} příspěvcích`)
};

export const series_rule = /** @type {(inputs: Series_RuleInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (i?.freq === "daily" && countPlural === "one") return /** @type {LocalizedString} */ (`Každý den`);
	if (i?.freq === "daily" && countPlural === "few") return /** @type {LocalizedString} */ (`Každé ${i?.count} dny`);
	if (i?.freq === "weekly" && countPlural === "one") return /** @type {LocalizedString} */ (`Každý týden: ${i?.days}`);
	if (i?.freq === "weekly" && countPlural === "few") return /** @type {LocalizedString} */ (`Každé ${i?.count} týdny: ${i?.days}`);
	if (i?.freq === "daily") return /** @type {LocalizedString} */ (`Každých ${i?.count} dní`);
	if (i?.freq === "weekly") return /** @type {LocalizedString} */ (`Každých ${i?.count} týdnů: ${i?.days}`);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Každý měsíc, ${i?.day}. den`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Každé ${i?.count} měsíce, ${i?.day}. den`);
	return /** @type {LocalizedString} */ (`Každých ${i?.count} měsíců, ${i?.day}. den`)
};

export const series_until = /** @type {(inputs: Series_UntilInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Končí ${i?.date}`)
};

export const settings_save = /** @type {(inputs: Settings_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uložit`)
};

export const settings_title = /** @type {(inputs: Settings_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastavení`)
};

export const standing_keep = /** @type {(inputs: Standing_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ponechat`)
};

export const standing_notice = /** @type {(inputs: Standing_NoticeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Naplánoval to API klíč na základě trvalého schválení. Pokud to přesunete, zrušíte plán nebo příspěvek zrušíte, klíč to může naplánovat znovu.`)
};

export const standing_revoke = /** @type {(inputs: Standing_RevokeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušit trvalé schválení`)
};

export const standing_revoke_body = /** @type {(inputs: Standing_Revoke_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Všechny příspěvky, které jsou podle něj ještě naplánované, se vrátí mezi koncepty. Dokud někdo neudělí nové, klíč nemůže na tomto kanálu plánovat bez schválení.`)
};

export const standing_revoke_named = /** @type {(inputs: Standing_Revoke_NamedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Zrušit trvalé schválení pro ${i?.channel}`)
};

export const standing_revoke_short = /** @type {(inputs: Standing_Revoke_ShortInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušit`)
};

export const standing_revoke_title = /** @type {(inputs: Standing_Revoke_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušit toto trvalé schválení?`)
};

export const standing_revoked = /** @type {(inputs: Standing_RevokedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Trvalé schválení je zrušeno.`)
};

export const standing_row_cap = /** @type {(inputs: Standing_Row_CapInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Denní limit: ${i?.count}`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Denní limit: ${i?.count}`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Denní limit: ${i?.count}`);
	return /** @type {LocalizedString} */ (`Denní limit: ${i?.count}`)
};

export const standing_row_paused = /** @type {(inputs: Standing_Row_PausedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pozastavené po obnově`)
};

export const standing_row_until = /** @type {(inputs: Standing_Row_UntilInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Platí do ${i?.date}`)
};

export const standing_row_used = /** @type {(inputs: Standing_Row_UsedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Zatím naplánován ${i?.count}`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Zatím naplánovány ${i?.count}`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Zatím naplánováno ${i?.count}`);
	return /** @type {LocalizedString} */ (`Zatím naplánováno ${i?.count}`)
};

export const tags_add = /** @type {(inputs: Tags_AddInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přidat štítek`)
};

export const tags_create = /** @type {(inputs: Tags_CreateInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vytvořit štítek „${i?.name}“`)
};

export const tags_exists = /** @type {(inputs: Tags_ExistsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Štítek s tímto názvem už existuje.`)
};

export const tags_full = /** @type {(inputs: Tags_FullInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Příspěvek může mít nejvýše ${i?.count} štítek.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Příspěvek může mít nejvýše ${i?.count} štítky.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Příspěvek může mít nejvýše ${i?.count} štítku.`);
	return /** @type {LocalizedString} */ (`Příspěvek může mít nejvýše ${i?.count} štítků.`)
};

export const tags_label = /** @type {(inputs: Tags_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Štítky`)
};

export const tags_limit = /** @type {(inputs: Tags_LimitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento pracovní prostor už má maximální počet štítků. Nejdřív některý smažte v Nastavení.`)
};

export const tags_no_match = /** @type {(inputs: Tags_No_MatchInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hledání neodpovídá žádný štítek`)
};

export const tags_none = /** @type {(inputs: Tags_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bez štítků`)
};

export const tags_out_of_scope = /** @type {(inputs: Tags_Out_Of_ScopeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Máte přístup jen k části tohoto pracovního prostoru, proto nemůžete vytvářet štítky.`)
};

export const tags_remove = /** @type {(inputs: Tags_RemoveInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odebrat štítek ${i?.name}`)
};

export const technical_details = /** @type {(inputs: Technical_DetailsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Technické podrobnosti`)
};

export const theme_dark = /** @type {(inputs: Theme_DarkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vzhled: tmavý`)
};

export const theme_light = /** @type {(inputs: Theme_LightInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vzhled: světlý`)
};

export const tiktok_approver_chose = /** @type {(inputs: Tiktok_Approver_ChoseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastavení TikToku pochází ze schválení.`)
};

export const tiktok_approver_picks = /** @type {(inputs: Tiktok_Approver_PicksInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastavení TikToku vybere schvalovatel při schválení.`)
};

export const tiktok_branded = /** @type {(inputs: Tiktok_BrandedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Značkový obsah`)
};

export const tiktok_branded_consent = /** @type {(inputs: Tiktok_Branded_ConsentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zveřejněním souhlasíte se Zásadami pro značkový obsah a s Potvrzením o používání hudby od TikToku.`)
};

export const tiktok_branded_hint = /** @type {(inputs: Tiktok_Branded_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Propagujete jinou značku nebo třetí stranu.`)
};

export const tiktok_branded_link = /** @type {(inputs: Tiktok_Branded_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zásady pro značkový obsah`)
};

export const tiktok_branded_private = /** @type {(inputs: Tiktok_Branded_PrivateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Viditelnost značkového obsahu nemůže být soukromá.`)
};

export const tiktok_comment = /** @type {(inputs: Tiktok_CommentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentovat`)
};

export const tiktok_disclose = /** @type {(inputs: Tiktok_DiscloseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Označit komerční obsah`)
};

export const tiktok_disclose_hint = /** @type {(inputs: Tiktok_Disclose_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zapněte, pokud video propaguje vás, třetí stranu nebo obojí.`)
};

export const tiktok_disclose_missing = /** @type {(inputs: Tiktok_Disclose_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uveďte, zda obsah propaguje vás, třetí stranu nebo obojí.`)
};

export const tiktok_duet = /** @type {(inputs: Tiktok_DuetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Duet`)
};

export const tiktok_interactions = /** @type {(inputs: Tiktok_InteractionsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Divákům povolit`)
};

export const tiktok_label_paid = /** @type {(inputs: Tiktok_Label_PaidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše fotka nebo video dostane označení „Placené partnerství“.`)
};

export const tiktok_label_promotional = /** @type {(inputs: Tiktok_Label_PromotionalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše fotka nebo video dostane označení „Propagační obsah“.`)
};

export const tiktok_music_consent = /** @type {(inputs: Tiktok_Music_ConsentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zveřejněním souhlasíte s Potvrzením o používání hudby od TikToku.`)
};

export const tiktok_music_link = /** @type {(inputs: Tiktok_Music_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Potvrzení o používání hudby`)
};

export const tiktok_panel_title = /** @type {(inputs: Tiktok_Panel_TitleInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`TikTok: ${i?.channel}`)
};

export const tiktok_posting_as = /** @type {(inputs: Tiktok_Posting_AsInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Zveřejní se jako ${i?.nickname}`)
};

export const tiktok_privacy = /** @type {(inputs: Tiktok_PrivacyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kdo může video sledovat`)
};

export const tiktok_privacy_followers = /** @type {(inputs: Tiktok_Privacy_FollowersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sledující`)
};

export const tiktok_privacy_friends = /** @type {(inputs: Tiktok_Privacy_FriendsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přátelé`)
};

export const tiktok_privacy_only_me = /** @type {(inputs: Tiktok_Privacy_Only_MeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jen já`)
};

export const tiktok_privacy_public = /** @type {(inputs: Tiktok_Privacy_PublicInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Všichni`)
};

export const tiktok_private_until_audit = /** @type {(inputs: Tiktok_Private_Until_AuditInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Dokud TikTok nezkontroluje aplikaci tohoto serveru, příspěvky vidí jen jejich autor.`)
};

export const tiktok_processing = /** @type {(inputs: Tiktok_ProcessingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Po odeslání může trvat několik minut, než TikTok video zpracuje a zobrazí v profilu.`)
};

export const tiktok_retry = /** @type {(inputs: Tiktok_RetryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zkusit znovu`)
};

export const tiktok_stitch = /** @type {(inputs: Tiktok_StitchInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stitch`)
};

export const tiktok_turned_off = /** @type {(inputs: Tiktok_Turned_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vypnuto v nastavení TikToku`)
};

export const tiktok_unreachable = /** @type {(inputs: Tiktok_UnreachableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`TikTok teď není dostupný.`)
};

export const tiktok_your_brand = /** @type {(inputs: Tiktok_Your_BrandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše značka`)
};

export const tiktok_your_brand_hint = /** @type {(inputs: Tiktok_Your_Brand_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Propagujete sebe nebo vlastní firmu.`)
};

export const video_cleared = /** @type {(inputs: Video_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video bylo po zveřejnění smazáno`)
};

export const warning_direction = /** @type {(inputs: Warning_DirectionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skryté značky mění pořadí, ve kterém se text zobrazuje. Může se číst jinak, než je napsaný.`)
};

export const warning_hidden = /** @type {(inputs: Warning_HiddenInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`V textu je ${i?.count} znak, který není vidět.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`V textu jsou ${i?.count} znaky, které nejsou vidět.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`V textu je ${i?.count} znaku, který není vidět.`);
	if (countPlural === "other") return /** @type {LocalizedString} */ (`V textu je ${i?.count} znaků, které nejsou vidět.`);
	return /** @type {LocalizedString} */ ("warning_hidden");
};

export const warning_hidden_text = /** @type {(inputs: Warning_Hidden_TextInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Je v nich napsáno: ${i?.text}`)
};

export const warning_incomplete = /** @type {(inputs: Warning_IncompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Část obsahu se nepodařilo zkontrolovat. Přečtěte si ho pozorně.`)
};

export const warning_link_credentials = /** @type {(inputs: Warning_Link_CredentialsInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.host}: adresa začíná jiným názvem, ale vede sem.`)
};

export const warning_link_encoded = /** @type {(inputs: Warning_Link_EncodedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.host}: adresa je zapsaná v kódu a může se zobrazit jako jiný název.`)
};

export const warning_link_ip_address = /** @type {(inputs: Warning_Link_Ip_AddressInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.host}: odkaz vede na číselnou adresu místo názvu webu.`)
};

export const warning_link_lookalike = /** @type {(inputs: Warning_Link_LookalikeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.host}: adresa obsahuje znaky, které se podobají jiným písmenům.`)
};

export const warning_link_malformed = /** @type {(inputs: Warning_Link_MalformedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.host}: adresa je zapsaná chybně a může vést jinam.`)
};

export const warning_link_masked = /** @type {(inputs: Warning_Link_MaskedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.host}: text odkazu uvádí jiný web.`)
};

export const warning_links = /** @type {(inputs: Warning_LinksInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkazy vedou na:`)
};

export const warning_settings = /** @type {(inputs: Warning_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastavení sítě, které tato stránka nezobrazuje, obsahuje nebo může obsahovat odkaz nebo skryté znaky. Zeptejte se na ně odesílatele.`)
};

export const warning_title = /** @type {(inputs: Warning_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zkontrolujte před rozhodnutím`)
};

export const workspace_label = /** @type {(inputs: Workspace_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pracovní prostor`)
};

export const write_retry = /** @type {(inputs: Write_RetryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zkusit znovu`)
};

export const write_retry_safe = /** @type {(inputs: Write_Retry_SafeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Opakovaný pokus to neudělá dvakrát.`)
};