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
	return /** @type {LocalizedString} */ (`Sign out`)
};

export const account_logout_codes = /** @type {(inputs: Account_Logout_CodesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your new recovery codes aren't saved yet. Save them first, then sign out.`)
};

export const account_menu = /** @type {(inputs: Account_MenuInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Account`)
};

export const analytics_as_of = /** @type {(inputs: Analytics_As_OfInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`As of ${i?.when}`)
};

export const analytics_metric = /** @type {(inputs: Analytics_MetricInputs) => LocalizedString} */ (i) => {
	if (i?.metric === "likes") return /** @type {LocalizedString} */ (`Likes`);
	if (i?.metric === "reposts") return /** @type {LocalizedString} */ (`Reposts`);
	if (i?.metric === "replies") return /** @type {LocalizedString} */ (`Replies`);
	if (i?.metric === "quotes") return /** @type {LocalizedString} */ (`Quotes`);
	if (i?.metric === "comments") return /** @type {LocalizedString} */ (`Comments`);
	if (i?.metric === "shares") return /** @type {LocalizedString} */ (`Shares`);
	if (i?.metric === "reactions") return /** @type {LocalizedString} */ (`Reactions`);
	if (i?.metric === "bookmarks") return /** @type {LocalizedString} */ (`Bookmarks`);
	if (i?.metric === "views") return /** @type {LocalizedString} */ (`Views`);
	if (i?.metric === "reach") return /** @type {LocalizedString} */ (`Reach`);
	if (i?.metric === "saves") return /** @type {LocalizedString} */ (`Saves`);
	if (i?.metric === "link_clicks") return /** @type {LocalizedString} */ (`Link clicks`);
	if (i?.metric === "watch_ms") return /** @type {LocalizedString} */ (`Watch time`);
	if (i?.metric === "avg_watch_ms") return /** @type {LocalizedString} */ (`Average watch time`);
	return /** @type {LocalizedString} */ (`Metric`)
};

export const analytics_missing = /** @type {(inputs: Analytics_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`—`)
};

export const analytics_not_reported = /** @type {(inputs: Analytics_Not_ReportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`not reported`)
};

export const analytics_title = /** @type {(inputs: Analytics_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Analytics`)
};

export const analytics_watch_late = /** @type {(inputs: Analytics_Watch_LateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`YouTube reports watch time 2 to 3 days late, so it can leave out the newest views.`)
};

export const app_name = /** @type {(inputs: App_NameInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut`)
};

export const approval_approve = /** @type {(inputs: Approval_ApproveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Approve`)
};

export const approval_bound = /** @type {(inputs: Approval_BoundInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`For ${i?.when} (${i?.tz})`)
};

export const approval_changed_after = /** @type {(inputs: Approval_Changed_AfterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This post changed after it was approved: request approval again.`)
};

export const approval_changes_requested = /** @type {(inputs: Approval_Changes_RequestedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Changes requested`)
};

export const approval_error_closed = /** @type {(inputs: Approval_Error_ClosedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This request was already decided. The latest state is shown.`)
};

export const approval_error_waiting = /** @type {(inputs: Approval_Error_WaitingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This post is already waiting for approval.`)
};

export const approval_not_approver = /** @type {(inputs: Approval_Not_ApproverInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You can't decide approvals in this workspace.`)
};

export const approval_note_label = /** @type {(inputs: Approval_Note_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Note for approvers (optional)`)
};

export const approval_outside_schedule = /** @type {(inputs: Approval_Outside_ScheduleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`That time is outside the approved window. Pick an approved time or request approval again.`)
};

export const approval_progress = /** @type {(inputs: Approval_ProgressInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.approved} of ${i?.count} approval`);
	return /** @type {LocalizedString} */ (`${i?.approved} of ${i?.count} approvals`)
};

export const approval_reauth_body = /** @type {(inputs: Approval_Reauth_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Deciding an approval needs your password again every 12 hours.`)
};

export const approval_reauth_body_code = /** @type {(inputs: Approval_Reauth_Body_CodeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Confirm with your password and a code from your authenticator app. A recovery code doesn't work here.`)
};

export const approval_reauth_confirm = /** @type {(inputs: Approval_Reauth_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Confirm`)
};

export const approval_reauth_failed = /** @type {(inputs: Approval_Reauth_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`That didn't work. Check the password: too many wrong tries sign you out.`)
};

export const approval_reauth_failed_code = /** @type {(inputs: Approval_Reauth_Failed_CodeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`That didn't work. Check the password and the code: too many wrong tries sign you out.`)
};

export const approval_reauth_title = /** @type {(inputs: Approval_Reauth_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Confirm your password`)
};

export const approval_reject = /** @type {(inputs: Approval_RejectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Reject`)
};

export const approval_request_again = /** @type {(inputs: Approval_Request_AgainInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Request approval again`)
};

export const approval_request_changes = /** @type {(inputs: Approval_Request_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ask for changes`)
};

export const approval_requested_by_key = /** @type {(inputs: Approval_Requested_By_KeyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Requested by an API key on ${i?.when}`)
};

export const approval_requested_by_member = /** @type {(inputs: Approval_Requested_By_MemberInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Requested by another member on ${i?.when}`)
};

export const approval_requested_by_you = /** @type {(inputs: Approval_Requested_By_YouInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Requested by you on ${i?.when}`)
};

export const approval_schedule_approved = /** @type {(inputs: Approval_Schedule_ApprovedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schedule as approved`)
};

export const approval_self = /** @type {(inputs: Approval_SelfInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You can't decide your own approval request.`)
};

export const approval_state_approved = /** @type {(inputs: Approval_State_ApprovedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Approved`)
};

export const approval_state_open = /** @type {(inputs: Approval_State_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Waiting for approval`)
};

export const approval_state_rejected = /** @type {(inputs: Approval_State_RejectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Rejected`)
};

export const approval_state_revoked = /** @type {(inputs: Approval_State_RevokedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Revoked`)
};

export const approval_state_voided = /** @type {(inputs: Approval_State_VoidedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No longer valid`)
};

export const approval_state_withdrawn = /** @type {(inputs: Approval_State_WithdrawnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Withdrawn`)
};

export const approval_title = /** @type {(inputs: Approval_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Approval`)
};

export const approval_tolerance = /** @type {(inputs: Approval_ToleranceInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`± ${i?.count} minute`);
	return /** @type {LocalizedString} */ (`± ${i?.count} minutes`)
};

export const approval_void_content = /** @type {(inputs: Approval_Void_ContentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The content changed after the request.`)
};

export const approval_void_destinations = /** @type {(inputs: Approval_Void_DestinationsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The channels changed after the request.`)
};

export const approval_void_policy = /** @type {(inputs: Approval_Void_PolicyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The approval rules changed.`)
};

export const approval_void_post_deleted = /** @type {(inputs: Approval_Void_Post_DeletedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The post was deleted.`)
};

export const approval_void_schedule = /** @type {(inputs: Approval_Void_ScheduleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The time changed after the request.`)
};

export const approval_withdraw = /** @type {(inputs: Approval_WithdrawInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Withdraw`)
};

export const best_times_engagements = /** @type {(inputs: Best_Times_EngagementsInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} post, about ${i?.ratio}× the engagements of similar posts at other times`);
	return /** @type {LocalizedString} */ (`${i?.count} posts, about ${i?.ratio}× the engagements of similar posts at other times`)
};

export const best_times_missing = /** @type {(inputs: Best_Times_MissingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Posts counted so far: ${i?.posts} of ${i?.needed} needed. A post counts for 180 days once it has a week of numbers.`)
};

export const best_times_none = /** @type {(inputs: Best_Times_NoneInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`No time stands out clearly yet in ${i?.count} measured post. It takes about three months of posts, often more than 100.`);
	return /** @type {LocalizedString} */ (`No time stands out clearly yet in ${i?.count} measured posts. It takes about three months of posts, often more than 100.`)
};

export const best_times_title = /** @type {(inputs: Best_Times_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Best times to post`)
};

export const best_times_views = /** @type {(inputs: Best_Times_ViewsInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} post, about ${i?.ratio}× the views of similar posts at other times`);
	return /** @type {LocalizedString} */ (`${i?.count} posts, about ${i?.ratio}× the views of similar posts at other times`)
};

export const brand_filter = /** @type {(inputs: Brand_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Filter by brand`)
};

export const brand_filter_all = /** @type {(inputs: Brand_Filter_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`All brands`)
};

export const brand_filter_gone = /** @type {(inputs: Brand_Filter_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Selected brand`)
};

export const brand_none = /** @type {(inputs: Brand_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No brand`)
};

export const calendar_title = /** @type {(inputs: Calendar_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Calendar`)
};

export const calendar_untitled = /** @type {(inputs: Calendar_UntitledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No text`)
};

export const calendar_view_day = /** @type {(inputs: Calendar_View_DayInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Day`)
};

export const change_wait = /** @type {(inputs: Change_WaitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Wait a moment, your change is still being saved.`)
};

export const channel_status_active = /** @type {(inputs: Channel_Status_ActiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Active`)
};

export const channel_status_disabled = /** @type {(inputs: Channel_Status_DisabledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Disabled`)
};

export const channel_status_disconnected = /** @type {(inputs: Channel_Status_DisconnectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Disconnected`)
};

export const channel_status_needs_reauth = /** @type {(inputs: Channel_Status_Needs_ReauthInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Needs reconnecting`)
};

export const channels_brand_archived = /** @type {(inputs: Channels_Brand_ArchivedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`That brand is archived. Pick another one.`)
};

export const channels_disconnect_discord = /** @type {(inputs: Channels_Disconnect_DiscordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This also removes Kronaut's webhook from the Discord channel.`)
};

export const channels_disconnect_discord_bot = /** @type {(inputs: Channels_Disconnect_Discord_BotInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut's bot stays in the Discord server until you remove it in the server settings.`)
};

export const channels_disconnect_google = /** @type {(inputs: Channels_Disconnect_GoogleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This also revokes Kronaut's access at Google. Other YouTube channels connected with the same Google account will need to reconnect.`)
};

export const channels_disconnect_telegram = /** @type {(inputs: Channels_Disconnect_TelegramInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut only forgets this channel. To stop the bot from posting, remove it from the channel's admins in Telegram.`)
};

export const channels_empty_title = /** @type {(inputs: Channels_Empty_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No channels yet`)
};

export const channels_expires = /** @type {(inputs: Channels_ExpiresInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Access expires ${i?.date}`)
};

export const close = /** @type {(inputs: CloseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Close`)
};

export const compose_add_to_queue = /** @type {(inputs: Compose_Add_To_QueueInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Add to queue`)
};

export const compose_comment_near = /** @type {(inputs: Compose_Comment_NearInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The first comment is close to the text limit for ${i?.channels}.`)
};

export const compose_comment_too_long = /** @type {(inputs: Compose_Comment_Too_LongInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The first comment is too long for ${i?.channel} (${i?.count}/${i?.max})`)
};

export const compose_cover_issue_too_large = /** @type {(inputs: Compose_Cover_Issue_Too_LargeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: the cover can have at most ${i?.max}.`)
};

export const compose_cover_issue_type = /** @type {(inputs: Compose_Cover_Issue_TypeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: the cover's image format isn't accepted there. Use a JPEG or a moment of the video.`)
};

export const compose_date = /** @type {(inputs: Compose_DateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Date`)
};

export const compose_duplicate_text = /** @type {(inputs: Compose_Duplicate_TextInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channels} would post the same text. ${i?.network} forbids identical posts across several accounts, so vary the text for each.`)
};

export const compose_error_conflict = /** @type {(inputs: Compose_Error_ConflictInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The post changed in the meantime. Try again.`)
};

export const compose_error_when_missing = /** @type {(inputs: Compose_Error_When_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pick a date and a time.`)
};

export const compose_image_preview = /** @type {(inputs: Compose_Image_PreviewInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Preview of image ${i?.position}`)
};

export const compose_image_remove = /** @type {(inputs: Compose_Image_RemoveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Remove`)
};

export const compose_issue_comment_empty = /** @type {(inputs: Compose_Issue_Comment_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The first comment is empty.`)
};

export const compose_issue_on_channel = /** @type {(inputs: Compose_Issue_On_ChannelInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.message}`)
};

export const compose_issue_reply_empty = /** @type {(inputs: Compose_Issue_Reply_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Reply ${i?.position} is empty.`)
};

export const compose_limit_channel = /** @type {(inputs: Compose_Limit_ChannelInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel} (${i?.network})`)
};

export const compose_limit_forbidden = /** @type {(inputs: Compose_Limit_ForbiddenInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The text for ${i?.channel} can't contain ${i?.chars}`)
};

export const compose_limit_near = /** @type {(inputs: Compose_Limit_NearInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Close to the text limit for ${i?.channels}.`)
};

export const compose_limit_too_long = /** @type {(inputs: Compose_Limit_Too_LongInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Too long for ${i?.channel} (${i?.count}/${i?.max})`)
};

export const compose_limit_too_many_hashtags = /** @type {(inputs: Compose_Limit_Too_Many_HashtagsInputs) => LocalizedString} */ (i) => {
	const maxPlural = __paraglideRegistry.plural("en", i?.max, {}, true);
	if (maxPlural === "one") return /** @type {LocalizedString} */ (`${i?.channel} allows up to ${i?.max} hashtag`);
	return /** @type {LocalizedString} */ (`${i?.channel} allows up to ${i?.max} hashtags`)
};

export const compose_limit_too_many_links = /** @type {(inputs: Compose_Limit_Too_Many_LinksInputs) => LocalizedString} */ (i) => {
	const maxPlural = __paraglideRegistry.plural("en", i?.max, {}, true);
	if (maxPlural === "one") return /** @type {LocalizedString} */ (`${i?.channel} allows up to ${i?.max} link`);
	return /** @type {LocalizedString} */ (`${i?.channel} allows up to ${i?.max} links`)
};

export const compose_limit_too_many_mentions = /** @type {(inputs: Compose_Limit_Too_Many_MentionsInputs) => LocalizedString} */ (i) => {
	const maxPlural = __paraglideRegistry.plural("en", i?.max, {}, true);
	if (maxPlural === "one") return /** @type {LocalizedString} */ (`${i?.channel} allows up to ${i?.max} mention`);
	return /** @type {LocalizedString} */ (`${i?.channel} allows up to ${i?.max} mentions`)
};

export const compose_limit_usage = /** @type {(inputs: Compose_Limit_UsageInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.network} ${i?.count}/${i?.max}`)
};

export const compose_preview_title = /** @type {(inputs: Compose_Preview_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Preview`)
};

export const compose_publish_now = /** @type {(inputs: Compose_Publish_NowInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Publish now`)
};

export const compose_publishing = /** @type {(inputs: Compose_PublishingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Publishing…`)
};

export const compose_queue_empty = /** @type {(inputs: Compose_Queue_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel} has an empty queue.`)
};

export const compose_queue_next = /** @type {(inputs: Compose_Queue_NextInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.when} (${i?.tz})`)
};

export const compose_reply_near = /** @type {(inputs: Compose_Reply_NearInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Reply ${i?.position} is close to the text limit for ${i?.channels}.`)
};

export const compose_reply_too_long = /** @type {(inputs: Compose_Reply_Too_LongInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Reply ${i?.position} is too long for ${i?.channel} (${i?.count}/${i?.max})`)
};

export const compose_reply_too_many_links = /** @type {(inputs: Compose_Reply_Too_Many_LinksInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Reply ${i?.position} has more links than ${i?.channel} allows (${i?.max})`)
};

export const compose_request_approval = /** @type {(inputs: Compose_Request_ApprovalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Request approval`)
};

export const compose_requesting_approval = /** @type {(inputs: Compose_Requesting_ApprovalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Requesting approval…`)
};

export const compose_save_draft = /** @type {(inputs: Compose_Save_DraftInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Save draft`)
};

export const compose_saving_draft = /** @type {(inputs: Compose_Saving_DraftInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Saving…`)
};

export const compose_schedule = /** @type {(inputs: Compose_ScheduleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schedule`)
};

export const compose_scheduling = /** @type {(inputs: Compose_SchedulingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Scheduling…`)
};

export const compose_time = /** @type {(inputs: Compose_TimeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Time`)
};

export const compose_time_zone = /** @type {(inputs: Compose_Time_ZoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Time zone: ${i?.tz}`)
};

export const compose_video_ai_failed = /** @type {(inputs: Compose_Video_Ai_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The AI label couldn't be saved.`)
};

export const compose_video_ai_saving = /** @type {(inputs: Compose_Video_Ai_SavingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Saving the AI label…`)
};

export const compose_video_error = /** @type {(inputs: Compose_Video_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The video couldn't be uploaded.`)
};

export const compose_video_issue_aspect = /** @type {(inputs: Compose_Video_Issue_AspectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The video's aspect ratio doesn't fit ${i?.channel}.`)
};

export const compose_video_issue_frame_rate = /** @type {(inputs: Compose_Video_Issue_Frame_RateInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The video's frame rate is higher than ${i?.channel} allows (${i?.max} fps).`)
};

export const compose_video_issue_kind = /** @type {(inputs: Compose_Video_Issue_KindInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel} doesn't take a video for this kind of post.`)
};

export const compose_video_issue_metadata = /** @type {(inputs: Compose_Video_Issue_MetadataInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The video's length or size couldn't be read for ${i?.channel}.`)
};

export const compose_video_issue_mime = /** @type {(inputs: Compose_Video_Issue_MimeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel} doesn't accept this video's format.`)
};

export const compose_video_issue_resolution = /** @type {(inputs: Compose_Video_Issue_ResolutionInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The video's resolution is higher than ${i?.channel} allows.`)
};

export const compose_video_issue_resolution_low = /** @type {(inputs: Compose_Video_Issue_Resolution_LowInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The video's resolution is lower than ${i?.channel} needs.`)
};

export const compose_video_issue_too_large = /** @type {(inputs: Compose_Video_Issue_Too_LargeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The video is larger than ${i?.channel} allows (${i?.max}).`)
};

export const compose_video_issue_too_long = /** @type {(inputs: Compose_Video_Issue_Too_LongInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The video is longer than ${i?.channel} allows (${i?.max}).`)
};

export const compose_video_issue_too_short = /** @type {(inputs: Compose_Video_Issue_Too_ShortInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The video is shorter than ${i?.channel} needs (${i?.min}).`)
};

export const compose_video_issue_total = /** @type {(inputs: Compose_Video_Issue_TotalInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The video and the images together are larger than ${i?.channel} allows (${i?.max}).`)
};

export const compose_video_preview_card = /** @type {(inputs: Compose_Video_Preview_CardInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video preview`)
};

export const compose_video_rejected_stream_missing = /** @type {(inputs: Compose_Video_Rejected_Stream_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The file has no video track.`)
};

export const compose_video_rejected_too_large = /** @type {(inputs: Compose_Video_Rejected_Too_LargeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The converted video would be larger than ${i?.max}.`)
};

export const compose_video_rejected_too_long = /** @type {(inputs: Compose_Video_Rejected_Too_LongInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The video is longer than ${i?.max}.`)
};

export const compose_video_rejected_too_short = /** @type {(inputs: Compose_Video_Rejected_Too_ShortInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The video is shorter than ${i?.min}.`)
};

export const compose_video_rejected_unreadable = /** @type {(inputs: Compose_Video_Rejected_UnreadableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The video couldn't be read. Try exporting it again.`)
};

export const compose_video_wait = /** @type {(inputs: Compose_Video_WaitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Wait for the video to finish processing.`)
};

export const compose_when_title = /** @type {(inputs: Compose_When_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`When`)
};

export const compose_x_cost = /** @type {(inputs: Compose_X_CostInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.channel}: 1 post, about ${i?.cost} in X API credits`);
	return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.count} posts, about ${i?.cost} in X API credits`)
};

export const compose_x_cost_rates = /** @type {(inputs: Compose_X_Cost_RatesInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`X API pricing: ${i?.price} per post, ${i?.linkPrice} for a post with a link.`)
};

export const cover_by_hand = /** @type {(inputs: Cover_By_HandInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`This post is published by hand in ${i?.network}, and the cover is set there too.`)
};

export const cover_part = /** @type {(inputs: Cover_PartInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Cover cut to ${i?.ratio}`)
};

export const cover_parts = /** @type {(inputs: Cover_PartsInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`What ${i?.network} shows of it:`)
};

export const cover_title = /** @type {(inputs: Cover_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cover`)
};

export const cover_unavailable = /** @type {(inputs: Cover_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This picture can't be shown.`)
};

export const cover_unused = /** @type {(inputs: Cover_UnusedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.network} gets the video without this cover.`)
};

export const destination_state_awaiting_manual = /** @type {(inputs: Destination_State_Awaiting_ManualInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Waiting for you to post it`)
};

export const destination_state_blocked = /** @type {(inputs: Destination_State_BlockedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Blocked`)
};

export const destination_state_canceled = /** @type {(inputs: Destination_State_CanceledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Canceled`)
};

export const destination_state_draft = /** @type {(inputs: Destination_State_DraftInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Draft`)
};

export const destination_state_failed = /** @type {(inputs: Destination_State_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Failed`)
};

export const destination_state_part_waiting = /** @type {(inputs: Destination_State_Part_WaitingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Live, next part to come`)
};

export const destination_state_published = /** @type {(inputs: Destination_State_PublishedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Published`)
};

export const destination_state_publishing = /** @type {(inputs: Destination_State_PublishingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Publishing`)
};

export const destination_state_retry_wait = /** @type {(inputs: Destination_State_Retry_WaitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Waiting to retry`)
};

export const destination_state_scheduled = /** @type {(inputs: Destination_State_ScheduledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Scheduled`)
};

export const destination_state_unconfirmed = /** @type {(inputs: Destination_State_UnconfirmedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Not confirmed`)
};

export const destination_state_verifying = /** @type {(inputs: Destination_State_VerifyingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Checking`)
};

export const dialog_close = /** @type {(inputs: Dialog_CloseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Close`)
};

export const dismiss = /** @type {(inputs: DismissInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Dismiss`)
};

export const duplicate_ack = /** @type {(inputs: Duplicate_AckInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This may post twice`)
};

export const duplicate_body = /** @type {(inputs: Duplicate_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The network may have received it. Sending it again could publish it twice.`)
};

export const duplicate_confirm = /** @type {(inputs: Duplicate_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Send again anyway`)
};

export const duplicate_title = /** @type {(inputs: Duplicate_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`It may already be live`)
};

export const error_approval_required = /** @type {(inputs: Error_Approval_RequiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This needs an approval first.`)
};

export const error_changed = /** @type {(inputs: Error_ChangedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`It changed in the meantime. Reload the page and try again.`)
};

export const error_destination_live = /** @type {(inputs: Error_Destination_LiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`It's already published or being published, so it can't be changed.`)
};

export const error_forbidden = /** @type {(inputs: Error_ForbiddenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This request was blocked. Reload the page and try again.`)
};

export const error_generic = /** @type {(inputs: Error_GenericInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Something went wrong. Try again.`)
};

export const error_in_use = /** @type {(inputs: Error_In_UseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`It's still in use, so it can't be removed.`)
};

export const error_invalid_credentials = /** @type {(inputs: Error_Invalid_CredentialsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The email or password is incorrect.`)
};

export const error_invalid_request = /** @type {(inputs: Error_Invalid_RequestInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Check the fields and try again.`)
};

export const error_limit_reached = /** @type {(inputs: Error_Limit_ReachedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You've reached the limit. Remove one before you add another.`)
};

export const error_logout_failed = /** @type {(inputs: Error_Logout_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Signing out didn't work. Try again.`)
};

export const error_media_cleared = /** @type {(inputs: Error_Media_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The file was deleted after publishing. Upload it again to use it.`)
};

export const error_not_editable = /** @type {(inputs: Error_Not_EditableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`It can't be changed anymore.`)
};

export const error_not_found = /** @type {(inputs: Error_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`It no longer exists. Reload the page to see what's there now.`)
};

export const error_rate_limited = /** @type {(inputs: Error_Rate_LimitedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Too many attempts. Wait a moment and try again.`)
};

export const error_too_large = /** @type {(inputs: Error_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`That's too large.`)
};

export const error_try_again = /** @type {(inputs: Error_Try_AgainInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`That didn't go through. Try again.`)
};

export const error_unavailable = /** @type {(inputs: Error_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut can't be reached right now. Try again in a moment.`)
};

export const error_unconfirmed = /** @type {(inputs: Error_UnconfirmedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Not confirmed. It may have been saved; check before changing anything.`)
};

export const error_unsupported_type = /** @type {(inputs: Error_Unsupported_TypeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This file type isn't supported.`)
};

export const factor_bar_hide = /** @type {(inputs: Factor_Bar_HideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hide for a week`)
};

export const factor_bar_text = /** @type {(inputs: Factor_Bar_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Add a second step to your sign-in`)
};

export const group_filter = /** @type {(inputs: Group_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Filter by group`)
};

export const group_filter_all = /** @type {(inputs: Group_Filter_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`All groups`)
};

export const group_filter_gone = /** @type {(inputs: Group_Filter_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Selected group`)
};

export const inbox_badge = /** @type {(inputs: Inbox_BadgeInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} item needs action`);
	return /** @type {LocalizedString} */ (`${i?.count} items need action`)
};

export const inbox_badge_overflow = /** @type {(inputs: Inbox_Badge_OverflowInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.count}+`)
};

export const inbox_cancel = /** @type {(inputs: Inbox_CancelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cancel`)
};

export const inbox_confirm_back = /** @type {(inputs: Inbox_Confirm_BackInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Not now`)
};

export const inbox_load_failed = /** @type {(inputs: Inbox_Load_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The list couldn't be loaded. Try again.`)
};

export const issue_alt_text_required = /** @type {(inputs: Issue_Alt_Text_RequiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This network needs alt text on every image.`)
};

export const issue_alt_text_too_long = /** @type {(inputs: Issue_Alt_Text_Too_LongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`An alt text is too long for this network.`)
};

export const issue_aspect_out_of_range = /** @type {(inputs: Issue_Aspect_Out_Of_RangeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`An image's aspect ratio isn't allowed on this network.`)
};

export const issue_board_gone = /** @type {(inputs: Issue_Board_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This Pinterest board is gone, or Kronaut can no longer post to it. Connect the channel again to refresh its boards, then choose another board.`)
};

export const issue_business_account_required = /** @type {(inputs: Issue_Business_Account_RequiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pinterest lets Kronaut publish only for business accounts. Switch this Pinterest account to a business account, then connect it again.`)
};

export const issue_cover_after_the_end = /** @type {(inputs: Issue_Cover_After_The_EndInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The moment for the cover is after the end of the video. Choose another one.`)
};

export const issue_cover_too_large = /** @type {(inputs: Issue_Cover_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The cover's file is too large for this network.`)
};

export const issue_cover_too_many_moments = /** @type {(inputs: Issue_Cover_Too_Many_MomentsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Too many different moments were chosen as covers at once.`)
};

export const issue_cover_too_slow = /** @type {(inputs: Issue_Cover_Too_SlowInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Taking the cover out of the video took too long. Choose another moment or upload an image.`)
};

export const issue_cover_type_unsupported = /** @type {(inputs: Issue_Cover_Type_UnsupportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This network doesn't accept the cover's image format.`)
};

export const issue_cover_unreadable = /** @type {(inputs: Issue_Cover_UnreadableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut couldn't take this moment out of the video. Choose another one or upload an image.`)
};

export const issue_credits_depleted = /** @type {(inputs: Issue_Credits_DepletedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your X app has run out of API credits, so Kronaut can't post to any X channel. Buy credits in the X developer console, then send the post again.`)
};

export const issue_delay_needs_automatic = /** @type {(inputs: Issue_Delay_Needs_AutomaticInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A reply or comment can't have a delay if you publish by hand.`)
};

export const issue_delay_not_allowed = /** @type {(inputs: Issue_Delay_Not_AllowedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The main post can't have a delay.`)
};

export const issue_delays_too_long = /** @type {(inputs: Issue_Delays_Too_LongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The delays of the replies and the first comment add up to more than 24 hours.`)
};

export const issue_duration_too_long = /** @type {(inputs: Issue_Duration_Too_LongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The video is too long for this network.`)
};

export const issue_duration_too_short = /** @type {(inputs: Issue_Duration_Too_ShortInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The video is too short for this network.`)
};

export const issue_file_too_large = /** @type {(inputs: Issue_File_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`An image file is too large.`)
};

export const issue_forbidden_characters = /** @type {(inputs: Issue_Forbidden_CharactersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The text contains characters this network doesn't allow.`)
};

export const issue_forum_channel_unsupported = /** @type {(inputs: Issue_Forum_Channel_UnsupportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut can't post to Discord forum or media channels. Connect a text channel instead.`)
};

export const issue_frame_rate_too_high = /** @type {(inputs: Issue_Frame_Rate_Too_HighInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The video's frame rate is too high for this network.`)
};

export const issue_generic = /** @type {(inputs: Issue_GenericInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Something went wrong. The technical details say more.`)
};

export const issue_image_sides_too_long = /** @type {(inputs: Issue_Image_Sides_Too_LongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`An image's dimensions are too large for this network. Make it smaller.`)
};

export const issue_image_too_narrow = /** @type {(inputs: Issue_Image_Too_NarrowInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`An image is too narrow for this network.`)
};

export const issue_image_too_wide = /** @type {(inputs: Issue_Image_Too_WideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`An image is too wide for this network.`)
};

export const issue_in_past = /** @type {(inputs: Issue_In_PastInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`That time has already passed. Pick a later one.`)
};

export const issue_invalid_item_roles = /** @type {(inputs: Issue_Invalid_Item_RolesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The parts of the post are in an order that can't be published.`)
};

export const issue_invalid_repeat = /** @type {(inputs: Issue_Invalid_RepeatInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`These repeat settings aren't supported.`)
};

export const issue_invalid_time_zone = /** @type {(inputs: Issue_Invalid_Time_ZoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The time zone isn't recognised.`)
};

export const issue_item_empty = /** @type {(inputs: Issue_Item_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A part of the post is empty. Write something there or remove it.`)
};

export const issue_media_cleared = /** @type {(inputs: Issue_Media_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The video was deleted after publishing. Add it again to publish this post.`)
};

export const issue_media_kind_unsupported = /** @type {(inputs: Issue_Media_Kind_UnsupportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This kind of post doesn't accept this kind of file.`)
};

export const issue_media_metadata_missing = /** @type {(inputs: Issue_Media_Metadata_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The size or length of a file couldn't be read. Upload it again.`)
};

export const issue_media_not_allowed = /** @type {(inputs: Issue_Media_Not_AllowedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This kind of post can't include images.`)
};

export const issue_media_repeated = /** @type {(inputs: Issue_Media_RepeatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The same file is in the post more than once. This network takes each file only once.`)
};

export const issue_media_total_too_large = /** @type {(inputs: Issue_Media_Total_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The files are too large together for this network.`)
};

export const issue_mime_unsupported = /** @type {(inputs: Issue_Mime_UnsupportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This network doesn't accept this image format.`)
};

export const issue_missing_access = /** @type {(inputs: Issue_Missing_AccessInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut's bot can't see this Discord channel. Give it View Channel there, or connect the channel again.`)
};

export const issue_missing_permissions = /** @type {(inputs: Issue_Missing_PermissionsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut's bot lacks a permission in this Discord channel. Give it View Channel, Send Messages and Attach Files there, then try again.`)
};

export const issue_mixed_media_unsupported = /** @type {(inputs: Issue_Mixed_Media_UnsupportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This network doesn't allow images and a video in one post.`)
};

export const issue_no_items = /** @type {(inputs: Issue_No_ItemsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The post has no content.`)
};

export const issue_not_ready = /** @type {(inputs: Issue_Not_ReadyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`An image is still being processed. Try again in a moment.`)
};

export const issue_post_type_unavailable = /** @type {(inputs: Issue_Post_Type_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This kind of post isn't available for the channel.`)
};

export const issue_provider_unavailable = /** @type {(inputs: Issue_Provider_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This network isn't available on this server right now.`)
};

export const issue_queue_empty = /** @type {(inputs: Issue_Queue_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The channel's queue is empty.`)
};

export const issue_queue_full = /** @type {(inputs: Issue_Queue_FullInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No free queue slot in the next 8 weeks.`)
};

export const issue_repeat_blocked = /** @type {(inputs: Issue_Repeat_BlockedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This channel's network doesn't allow the same post again, so it can't repeat.`)
};

export const issue_repeat_manual_only = /** @type {(inputs: Issue_Repeat_Manual_OnlyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This channel needs each post chosen by a person, so it can't repeat.`)
};

export const issue_resolution_too_high = /** @type {(inputs: Issue_Resolution_Too_HighInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The video's resolution is too high for this network.`)
};

export const issue_resolution_too_low = /** @type {(inputs: Issue_Resolution_Too_LowInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The video's resolution is too low for this network.`)
};

export const issue_rest_too_late = /** @type {(inputs: Issue_Rest_Too_LateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The approval covers the rest for only 7 days after the post went live. Cancel the rest and write it by hand.`)
};

export const issue_setting_required = /** @type {(inputs: Issue_Setting_RequiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A required setting for this network is missing.`)
};

export const issue_tag_unknown = /** @type {(inputs: Issue_Tag_UnknownInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This tag no longer exists. Remove it and save again.`)
};

export const issue_text_too_long = /** @type {(inputs: Issue_Text_Too_LongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The text is too long for this network.`)
};

export const issue_too_few_media = /** @type {(inputs: Issue_Too_Few_MediaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This kind of post needs more images on this network.`)
};

export const issue_too_large = /** @type {(inputs: Issue_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The post is too large.`)
};

export const issue_too_many_hashtags = /** @type {(inputs: Issue_Too_Many_HashtagsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`There are too many hashtags for this network.`)
};

export const issue_too_many_links = /** @type {(inputs: Issue_Too_Many_LinksInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`There are too many links for this network.`)
};

export const issue_too_many_media = /** @type {(inputs: Issue_Too_Many_MediaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`There are too many images for this network.`)
};

export const issue_too_many_mentions = /** @type {(inputs: Issue_Too_Many_MentionsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`There are too many mentions for this network.`)
};

export const issue_too_many_videos = /** @type {(inputs: Issue_Too_Many_VideosInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`There are too many videos for this network.`)
};

export const issue_unknown_post_type = /** @type {(inputs: Issue_Unknown_Post_TypeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The network doesn't know this kind of post.`)
};

export const loading = /** @type {(inputs: LoadingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Loading…`)
};

export const locale_cs = /** @type {(inputs: Locale_CsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čeština`)
};

export const locale_en = /** @type {(inputs: Locale_EnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`English`)
};

export const locale_label = /** @type {(inputs: Locale_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Language`)
};

export const locale_save_failed = /** @type {(inputs: Locale_Save_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your language wasn't saved. Try again.`)
};

export const locale_sk = /** @type {(inputs: Locale_SkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Slovenčina`)
};

export const login_changes_unsure = /** @type {(inputs: Login_Changes_UnsureInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You were signed out while your password and your second step were being changed, so both changes may be done already. Sign in with the new password, or with the old one if that fails. Then look in the settings, under Account. If a second step is set up there, make new recovery codes, because the old ones may no longer work.`)
};

export const login_code_app_hint = /** @type {(inputs: Login_Code_App_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Open your authenticator app and enter the 6-digit code for Kronaut.`)
};

export const login_code_app_off = /** @type {(inputs: Login_Code_App_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Codes from your authenticator app are switched off after too many wrong ones. Signing in with a recovery code switches them back on.`)
};

export const login_code_app_off_session = /** @type {(inputs: Login_Code_App_Off_SessionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Codes from your authenticator app are switched off after too many wrong ones. Sign out, then sign in with a recovery code to switch them back on.`)
};

export const login_code_back = /** @type {(inputs: Login_Code_BackInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Back to the password`)
};

export const login_code_expired = /** @type {(inputs: Login_Code_ExpiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The sign-in has expired. Enter your password again.`)
};

export const login_code_incorrect = /** @type {(inputs: Login_Code_IncorrectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`That code didn't work. Enter the one your app shows now.`)
};

export const login_code_label = /** @type {(inputs: Login_Code_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Authenticator code`)
};

export const login_code_none = /** @type {(inputs: Login_Code_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You can't sign in with a code right now. Ask the person who runs this Kronaut for help.`)
};

export const login_code_passkey_only = /** @type {(inputs: Login_Code_Passkey_OnlyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Codes don't work for this account right now. Use your passkey.`)
};

export const login_code_recovery_hint = /** @type {(inputs: Login_Code_Recovery_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Enter one of the recovery codes you saved. Each works once.`)
};

export const login_code_recovery_incorrect = /** @type {(inputs: Login_Code_Recovery_IncorrectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`That recovery code didn't work. Check it or use another one.`)
};

export const login_code_recovery_label = /** @type {(inputs: Login_Code_Recovery_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Recovery code`)
};

export const login_code_title = /** @type {(inputs: Login_Code_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Enter your code`)
};

export const login_code_use_app = /** @type {(inputs: Login_Code_Use_AppInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Use the authenticator app instead`)
};

export const login_code_use_recovery = /** @type {(inputs: Login_Code_Use_RecoveryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Use a recovery code instead`)
};

export const login_email = /** @type {(inputs: Login_EmailInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Email`)
};

export const login_factor_unsure = /** @type {(inputs: Login_Factor_UnsureInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You were signed out while your second step was being changed, so the change may be done already. Sign in again and look in the settings, under Account. If a second step is set up there, make new recovery codes, because the old ones may no longer work.`)
};

export const login_new_here = /** @type {(inputs: Login_New_HereInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`New here? Set up your account`)
};

export const login_or = /** @type {(inputs: Login_OrInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`or`)
};

export const login_passkey = /** @type {(inputs: Login_PasskeyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sign in with a passkey`)
};

export const login_passkey_failed = /** @type {(inputs: Login_Passkey_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`That passkey didn't work. Try again or use another way to sign in.`)
};

export const login_password = /** @type {(inputs: Login_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Password`)
};

export const login_password_set = /** @type {(inputs: Login_Password_SetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your password is set. Sign in with it now.`)
};

export const login_password_unsure = /** @type {(inputs: Login_Password_UnsureInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You were signed out while your new password was being saved, so it may work already. Sign in with the new password. If that fails, use the old one.`)
};

export const login_session_expired = /** @type {(inputs: Login_Session_ExpiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your session has expired. Sign in again.`)
};

export const login_submit = /** @type {(inputs: Login_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sign in`)
};

export const login_submitting = /** @type {(inputs: Login_SubmittingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Signing in…`)
};

export const login_subtitle = /** @type {(inputs: Login_SubtitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Plan and publish your posts from one place.`)
};

export const login_title = /** @type {(inputs: Login_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sign in`)
};

export const media_download = /** @type {(inputs: Media_DownloadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Download`)
};

export const media_download_failed = /** @type {(inputs: Media_Download_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The file couldn't be downloaded. Try again.`)
};

export const media_download_slow = /** @type {(inputs: Media_Download_SlowInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This is taking longer than usual. The download will start by itself.`)
};

export const nav_channels = /** @type {(inputs: Nav_ChannelsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Channels`)
};

export const nav_inbox = /** @type {(inputs: Nav_InboxInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Needs action`)
};

export const nav_label = /** @type {(inputs: Nav_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Main`)
};

export const nav_media = /** @type {(inputs: Nav_MediaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Media`)
};

export const no_workspace_account = /** @type {(inputs: No_Workspace_AccountInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Account settings`)
};

export const no_workspace_body = /** @type {(inputs: No_Workspace_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You aren't a member of any open workspace. If you own one that was closed in the last 7 days, you can undo that in your account settings.`)
};

export const no_workspace_title = /** @type {(inputs: No_Workspace_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You have no open workspace`)
};

export const not_found_back = /** @type {(inputs: Not_Found_BackInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Go to the start page`)
};

export const not_found_title = /** @type {(inputs: Not_Found_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Page not found`)
};

export const notification_approval_requested = /** @type {(inputs: Notification_Approval_RequestedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A post is waiting for your approval`)
};

export const notification_approved = /** @type {(inputs: Notification_ApprovedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your post was approved`)
};

export const notification_awaiting_manual = /** @type {(inputs: Notification_Awaiting_ManualInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Ready for you to post on ${i?.account}`)
};

export const notification_expiring = /** @type {(inputs: Notification_ExpiringInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.account} needs reconnecting soon`)
};

export const notification_failed = /** @type {(inputs: Notification_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Couldn't publish to ${i?.account}`)
};

export const notification_generic = /** @type {(inputs: Notification_GenericInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Something needs your attention`)
};

export const notification_needs_reauth = /** @type {(inputs: Notification_Needs_ReauthInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.account} needs reconnecting`)
};

export const notification_rejected = /** @type {(inputs: Notification_RejectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your post was rejected`)
};

export const notification_rest_stopped = /** @type {(inputs: Notification_Rest_StoppedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The post on ${i?.account} is live, but its remaining replies or comment were stopped`)
};

export const notification_review_approved = /** @type {(inputs: Notification_Review_ApprovedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`A reviewer approved a post for ${i?.account}`)
};

export const notification_review_changes_requested = /** @type {(inputs: Notification_Review_Changes_RequestedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`A reviewer asked for changes to a post for ${i?.account}`)
};

export const notification_review_commented = /** @type {(inputs: Notification_Review_CommentedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`A reviewer commented on a post for ${i?.account}`)
};

export const notification_review_rejected = /** @type {(inputs: Notification_Review_RejectedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`A reviewer rejected a post for ${i?.account}`)
};

export const notification_standing_agent_ended = /** @type {(inputs: Notification_Standing_Agent_EndedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The connection of an app with a standing approval for ${i?.account} ended, so its posts there need an approval again`)
};

export const notification_standing_revoked = /** @type {(inputs: Notification_Standing_RevokedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`A standing approval for ${i?.account} was revoked`)
};

export const notification_standing_used = /** @type {(inputs: Notification_Standing_UsedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`An agent scheduled a post for ${i?.account} under your standing approval`)
};

export const notification_standing_voided = /** @type {(inputs: Notification_Standing_VoidedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`A post for ${i?.account} lost its standing approval and won't go out unless it's scheduled again`)
};

export const notification_unconfirmed = /** @type {(inputs: Notification_UnconfirmedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Not sure it was posted to ${i?.account}`)
};

export const notifications_button = /** @type {(inputs: Notifications_ButtonInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Notifications, ${i?.count} unread`);
	return /** @type {LocalizedString} */ (`Notifications, ${i?.count} unread`)
};

export const notifications_empty = /** @type {(inputs: Notifications_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You're all caught up`)
};

export const notifications_mark_all = /** @type {(inputs: Notifications_Mark_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Mark all as read`)
};

export const notifications_mark_failed = /** @type {(inputs: Notifications_Mark_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Couldn't mark them as read. Try again.`)
};

export const notifications_older = /** @type {(inputs: Notifications_OlderInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Older unread notifications are in Needs action.`)
};

export const notifications_title = /** @type {(inputs: Notifications_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Notifications`)
};

export const notifications_unread = /** @type {(inputs: Notifications_UnreadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Unread`)
};

export const page_failed = /** @type {(inputs: Page_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This page couldn't be loaded.`)
};

export const page_reload = /** @type {(inputs: Page_ReloadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Load it again`)
};

export const password_min_length = /** @type {(inputs: Password_Min_LengthInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Use at least ${i?.count} character.`);
	return /** @type {LocalizedString} */ (`Use at least ${i?.count} characters.`)
};

export const password_too_long = /** @type {(inputs: Password_Too_LongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This password is too long.`)
};

export const password_unchanged = /** @type {(inputs: Password_UnchangedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`That is your current password. Choose a different one.`)
};

export const post_action_delete = /** @type {(inputs: Post_Action_DeleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Delete`)
};

export const post_action_duplicate = /** @type {(inputs: Post_Action_DuplicateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Duplicate`)
};

export const post_action_edit = /** @type {(inputs: Post_Action_EditInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Edit`)
};

export const post_action_stats = /** @type {(inputs: Post_Action_StatsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stats`)
};

export const post_delete_body = /** @type {(inputs: Post_Delete_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`It leaves the calendar and every list, and you can't bring it back. Its data is erased for good after 30 days. Scheduled channels are canceled.`)
};

export const post_delete_confirm = /** @type {(inputs: Post_Delete_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Delete post`)
};

export const post_delete_forbidden = /** @type {(inputs: Post_Delete_ForbiddenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your role can't cancel this post's pending channels, so you can't delete it. Ask an editor or admin.`)
};

export const post_delete_keep = /** @type {(inputs: Post_Delete_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Keep post`)
};

export const post_delete_live = /** @type {(inputs: Post_Delete_LiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This post is going out or has parts left to send. Try again once it has finished, or cancel the rest first.`)
};

export const post_delete_published = /** @type {(inputs: Post_Delete_PublishedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`It stays live on ${i?.count} channel: deleting removes it from Kronaut, not from the network.`);
	return /** @type {LocalizedString} */ (`It stays live on ${i?.count} channels: deleting removes it from Kronaut, not from the network.`)
};

export const post_delete_title = /** @type {(inputs: Post_Delete_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Delete this post?`)
};

export const post_delete_unconfirmed = /** @type {(inputs: Post_Delete_UnconfirmedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`It may already be live on ${i?.count} channel; Kronaut couldn't confirm it. Deleting doesn't remove it from the network.`);
	return /** @type {LocalizedString} */ (`It may already be live on ${i?.count} channels; Kronaut couldn't confirm them. Deleting doesn't remove it from the network.`)
};

export const post_deleted = /** @type {(inputs: Post_DeletedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Post deleted.`)
};

export const post_destinations_title = /** @type {(inputs: Post_Destinations_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Channels`)
};

export const post_discard_body = /** @type {(inputs: Post_Discard_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`What you've written so far isn't saved.`)
};

export const post_discard_confirm = /** @type {(inputs: Post_Discard_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Discard`)
};

export const post_discard_keep = /** @type {(inputs: Post_Discard_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Keep editing`)
};

export const post_discard_title = /** @type {(inputs: Post_Discard_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Discard this post?`)
};

export const post_edit_title = /** @type {(inputs: Post_Edit_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Edit post`)
};

export const post_images = /** @type {(inputs: Post_ImagesInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} image`);
	return /** @type {LocalizedString} */ (`${i?.count} images`)
};

export const post_new_title = /** @type {(inputs: Post_New_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`New post`)
};

export const post_not_found = /** @type {(inputs: Post_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This post couldn't be loaded.`)
};

export const post_preview_empty = /** @type {(inputs: Post_Preview_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No preview is available for these channels.`)
};

export const post_preview_title = /** @type {(inputs: Post_Preview_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Post preview`)
};

export const post_scheduled_at = /** @type {(inputs: Post_Scheduled_AtInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Due ${i?.when}`)
};

export const post_short_link_failed = /** @type {(inputs: Post_Short_Link_FailedInputs) => LocalizedString} */ (i) => {
	if (i?.kind === "unauthorized") return /** @type {LocalizedString} */ (`Not shortened: the shortener refused the API key.`);
	if (i?.kind === "refused") return /** @type {LocalizedString} */ (`Not shortened: the shortener refused this link.`);
	if (i?.kind === "rate_limited") return /** @type {LocalizedString} */ (`Not shortened: the shortener got too many requests.`);
	if (i?.kind === "unavailable") return /** @type {LocalizedString} */ (`Not shortened: the shortener couldn't be reached.`);
	if (i?.kind === "timed_out") return /** @type {LocalizedString} */ (`Not shortened: the shortener took too long to answer.`);
	if (i?.kind === "url_blocked") return /** @type {LocalizedString} */ (`Not shortened: the shortener's address isn't allowed.`);
	if (i?.kind === "conflict") return /** @type {LocalizedString} */ (`Not shortened: the shortener already has a different link under this ID.`);
	if (i?.kind === "invalid_response") return /** @type {LocalizedString} */ (`Not shortened: the shortener's answer couldn't be read.`);
	return /** @type {LocalizedString} */ (`Not shortened.`)
};

export const post_short_link_pending = /** @type {(inputs: Post_Short_Link_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Will be shortened when published`)
};

export const post_short_links_title = /** @type {(inputs: Post_Short_Links_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Short links`)
};

export const post_summary_canceled = /** @type {(inputs: Post_Summary_CanceledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Canceled`)
};

export const post_summary_completed_all = /** @type {(inputs: Post_Summary_Completed_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Published`)
};

export const post_summary_completed_failed = /** @type {(inputs: Post_Summary_Completed_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Not published`)
};

export const post_summary_completed_partial = /** @type {(inputs: Post_Summary_Completed_PartialInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Partly published`)
};

export const post_summary_draft = /** @type {(inputs: Post_Summary_DraftInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Draft`)
};

export const post_summary_in_progress = /** @type {(inputs: Post_Summary_In_ProgressInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Publishing`)
};

export const post_summary_in_review = /** @type {(inputs: Post_Summary_In_ReviewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`In review`)
};

export const post_summary_needs_action = /** @type {(inputs: Post_Summary_Needs_ActionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Needs action`)
};

export const post_summary_scheduled = /** @type {(inputs: Post_Summary_ScheduledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Scheduled`)
};

export const post_title = /** @type {(inputs: Post_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Post`)
};

export const post_view = /** @type {(inputs: Post_ViewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`View post`)
};

export const post_view_on = /** @type {(inputs: Post_View_OnInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`View on ${i?.network}`)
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
	return /** @type {LocalizedString} */ (`Time zone`)
};

export const reason_account_disabled = /** @type {(inputs: Reason_Account_DisabledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The channel is disabled.`)
};

export const reason_account_disconnected = /** @type {(inputs: Reason_Account_DisconnectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The channel is disconnected.`)
};

export const reason_account_needs_reauth = /** @type {(inputs: Reason_Account_Needs_ReauthInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The channel needs reconnecting.`)
};

export const reason_account_out_of_scope = /** @type {(inputs: Reason_Account_Out_Of_ScopeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You no longer have access to this channel.`)
};

export const reason_ambiguous_response = /** @type {(inputs: Reason_Ambiguous_ResponseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The network's answer was unclear. It may be live.`)
};

export const reason_app_credentials_invalid = /** @type {(inputs: Reason_App_Credentials_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This network isn't set up correctly on this server. Ask the server admin.`)
};

export const reason_async_give_up = /** @type {(inputs: Reason_Async_Give_UpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The network never finished publishing it.`)
};

export const reason_attempts_exhausted = /** @type {(inputs: Reason_Attempts_ExhaustedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`It failed after several tries.`)
};

export const reason_entitlement_exceeded = /** @type {(inputs: Reason_Entitlement_ExceededInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your plan's limit is reached.`)
};

export const reason_generic = /** @type {(inputs: Reason_GenericInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`It needs your attention.`)
};

export const reason_interrupted_after_send = /** @type {(inputs: Reason_Interrupted_After_SendInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sending stopped after it went out. It may be live.`)
};

export const reason_late_window_exceeded = /** @type {(inputs: Reason_Late_Window_ExceededInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`It was too late to send it.`)
};

export const reason_media_processing_timeout = /** @type {(inputs: Reason_Media_Processing_TimeoutInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The network took too long to process the media.`)
};

export const reason_permanent_error = /** @type {(inputs: Reason_Permanent_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The network rejected it.`)
};

export const reason_policy_denied = /** @type {(inputs: Reason_Policy_DeniedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A workspace rule doesn't allow it.`)
};

export const reason_rate_limit_beyond_deadline = /** @type {(inputs: Reason_Rate_Limit_Beyond_DeadlineInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The network's rate limit lasted past the deadline.`)
};

export const reason_refresh_token_lost = /** @type {(inputs: Reason_Refresh_Token_LostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The channel's sign-in was lost. Reconnect it.`)
};

export const reason_restore_quarantine = /** @type {(inputs: Reason_Restore_QuarantineInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Held back after a restore. Check it before sending.`)
};

export const reason_thread_incomplete = /** @type {(inputs: Reason_Thread_IncompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The main post is live, but a reply or comment after it failed.`)
};

export const reason_verify_inconclusive = /** @type {(inputs: Reason_Verify_InconclusiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`It couldn't be checked whether it went live.`)
};

export const reason_verify_window_elapsed = /** @type {(inputs: Reason_Verify_Window_ElapsedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Checking took too long. It may be live.`)
};

export const reauth_passkey_body = /** @type {(inputs: Reauth_Passkey_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Use your passkey: a fingerprint, a face or the PIN of your device is enough.`)
};

export const reauth_passkey_confirm = /** @type {(inputs: Reauth_Passkey_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Confirm with a passkey`)
};

export const reauth_passkey_failed = /** @type {(inputs: Reauth_Passkey_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The passkey didn't work. Try again.`)
};

export const reauth_passkey_stale = /** @type {(inputs: Reauth_Passkey_StaleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your passkeys were made for another address and don't work here. Sign out, then sign in with a recovery code.`)
};

export const reauth_passkey_stale_set_up = /** @type {(inputs: Reauth_Passkey_Stale_Set_UpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your passkeys were made for another address and don't work here. You signed in with a recovery code, so you can set up a new second step for signing in now.`)
};

export const reauth_passkey_title = /** @type {(inputs: Reauth_Passkey_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Confirm that it's you`)
};

export const reauth_set_up = /** @type {(inputs: Reauth_Set_UpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Set it up`)
};

export const reauth_use_passkey = /** @type {(inputs: Reauth_Use_PasskeyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Use a passkey`)
};

export const reauth_use_password = /** @type {(inputs: Reauth_Use_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Use password and code`)
};

export const repeat_after = /** @type {(inputs: Repeat_AfterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`After a number of posts`)
};

export const repeat_daily = /** @type {(inputs: Repeat_DailyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Daily`)
};

export const repeat_ends = /** @type {(inputs: Repeat_EndsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ends`)
};

export const repeat_every = /** @type {(inputs: Repeat_EveryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Every`)
};

export const repeat_label = /** @type {(inputs: Repeat_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Repeat`)
};

export const repeat_monthly = /** @type {(inputs: Repeat_MonthlyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Monthly`)
};

export const repeat_never = /** @type {(inputs: Repeat_NeverInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Never`)
};

export const repeat_on = /** @type {(inputs: Repeat_OnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`On a date`)
};

export const repeat_warning = /** @type {(inputs: Repeat_WarningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Some networks reject the same text repeated within a week. Vary the text.`)
};

export const repeat_weekly = /** @type {(inputs: Repeat_WeeklyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Weekly`)
};

export const reset_confirm = /** @type {(inputs: Reset_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Repeat the password`)
};

export const reset_invalid_link = /** @type {(inputs: Reset_Invalid_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This link is invalid or has expired. Ask for a new one.`)
};

export const reset_mismatch = /** @type {(inputs: Reset_MismatchInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The passwords don't match.`)
};

export const reset_missing_token = /** @type {(inputs: Reset_Missing_TokenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Open this page from the link you received.`)
};

export const reset_password = /** @type {(inputs: Reset_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`New password`)
};

export const reset_submit = /** @type {(inputs: Reset_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Set password`)
};

export const reset_submitting = /** @type {(inputs: Reset_SubmittingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Saving…`)
};

export const reset_subtitle = /** @type {(inputs: Reset_SubtitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Choose a password for your Kronaut account.`)
};

export const reset_title = /** @type {(inputs: Reset_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Set your password`)
};

export const restore_pause_notice = /** @type {(inputs: Restore_Pause_NoticeInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} API key, agent, standing approval or webhook is paused after a restore. It does nothing until you confirm it.`);
	return /** @type {LocalizedString} */ (`${i?.count} API keys, agents, standing approvals and webhooks are paused after a restore. They do nothing until you confirm each one.`)
};

export const restore_pause_review = /** @type {(inputs: Restore_Pause_ReviewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Review`)
};

export const series_count = /** @type {(inputs: Series_CountInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Ends after ${i?.count} post`);
	return /** @type {LocalizedString} */ (`Ends after ${i?.count} posts`)
};

export const series_rule = /** @type {(inputs: Series_RuleInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (i?.freq === "daily" && countPlural === "one") return /** @type {LocalizedString} */ (`Every day`);
	if (i?.freq === "weekly" && countPlural === "one") return /** @type {LocalizedString} */ (`Every week on ${i?.days}`);
	if (i?.freq === "daily") return /** @type {LocalizedString} */ (`Every ${i?.count} days`);
	if (i?.freq === "weekly") return /** @type {LocalizedString} */ (`Every ${i?.count} weeks on ${i?.days}`);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Every month on day ${i?.day}`);
	return /** @type {LocalizedString} */ (`Every ${i?.count} months on day ${i?.day}`)
};

export const series_until = /** @type {(inputs: Series_UntilInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Ends on ${i?.date}`)
};

export const settings_save = /** @type {(inputs: Settings_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Save`)
};

export const settings_title = /** @type {(inputs: Settings_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Settings`)
};

export const standing_keep = /** @type {(inputs: Standing_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Keep`)
};

export const standing_notice = /** @type {(inputs: Standing_NoticeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Scheduled by an API key under a standing approval. If you move, unschedule or cancel it, the key can schedule it again.`)
};

export const standing_revoke = /** @type {(inputs: Standing_RevokeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Revoke standing approval`)
};

export const standing_revoke_body = /** @type {(inputs: Standing_Revoke_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Every post still scheduled under it goes back to draft. The key can't schedule on this channel without an approval until someone grants a new one.`)
};

export const standing_revoke_named = /** @type {(inputs: Standing_Revoke_NamedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Revoke standing approval for ${i?.channel}`)
};

export const standing_revoke_short = /** @type {(inputs: Standing_Revoke_ShortInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Revoke`)
};

export const standing_revoke_title = /** @type {(inputs: Standing_Revoke_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Revoke this standing approval?`)
};

export const standing_revoked = /** @type {(inputs: Standing_RevokedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Standing approval revoked.`)
};

export const standing_row_cap = /** @type {(inputs: Standing_Row_CapInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Daily cap ${i?.count}`);
	return /** @type {LocalizedString} */ (`Daily cap ${i?.count}`)
};

export const standing_row_paused = /** @type {(inputs: Standing_Row_PausedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Paused after a restore`)
};

export const standing_row_until = /** @type {(inputs: Standing_Row_UntilInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Until ${i?.date}`)
};

export const standing_row_used = /** @type {(inputs: Standing_Row_UsedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} scheduled so far`);
	return /** @type {LocalizedString} */ (`${i?.count} scheduled so far`)
};

export const tags_add = /** @type {(inputs: Tags_AddInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Add a tag`)
};

export const tags_create = /** @type {(inputs: Tags_CreateInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Create tag “${i?.name}”`)
};

export const tags_exists = /** @type {(inputs: Tags_ExistsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A tag with this name already exists.`)
};

export const tags_full = /** @type {(inputs: Tags_FullInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`A post can have at most ${i?.count} tag.`);
	return /** @type {LocalizedString} */ (`A post can have at most ${i?.count} tags.`)
};

export const tags_label = /** @type {(inputs: Tags_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tags`)
};

export const tags_limit = /** @type {(inputs: Tags_LimitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This workspace has reached its tag limit. Delete a tag in Settings first.`)
};

export const tags_no_match = /** @type {(inputs: Tags_No_MatchInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No matching tags`)
};

export const tags_none = /** @type {(inputs: Tags_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No tags`)
};

export const tags_out_of_scope = /** @type {(inputs: Tags_Out_Of_ScopeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You have access to only part of this workspace, so you can't create tags.`)
};

export const tags_remove = /** @type {(inputs: Tags_RemoveInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Remove tag ${i?.name}`)
};

export const technical_details = /** @type {(inputs: Technical_DetailsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Technical details`)
};

export const theme_dark = /** @type {(inputs: Theme_DarkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Theme: dark`)
};

export const theme_light = /** @type {(inputs: Theme_LightInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Theme: light`)
};

export const tiktok_approver_chose = /** @type {(inputs: Tiktok_Approver_ChoseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`TikTok's settings come from the approval.`)
};

export const tiktok_approver_picks = /** @type {(inputs: Tiktok_Approver_PicksInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The approver picks TikTok's settings when approving.`)
};

export const tiktok_branded = /** @type {(inputs: Tiktok_BrandedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Branded content`)
};

export const tiktok_branded_consent = /** @type {(inputs: Tiktok_Branded_ConsentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`By posting, you agree to TikTok's Branded Content Policy and Music Usage Confirmation.`)
};

export const tiktok_branded_hint = /** @type {(inputs: Tiktok_Branded_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You're promoting another brand or a third party.`)
};

export const tiktok_branded_link = /** @type {(inputs: Tiktok_Branded_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Branded Content Policy`)
};

export const tiktok_branded_private = /** @type {(inputs: Tiktok_Branded_PrivateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Branded content visibility cannot be set to private.`)
};

export const tiktok_comment = /** @type {(inputs: Tiktok_CommentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Comment`)
};

export const tiktok_disclose = /** @type {(inputs: Tiktok_DiscloseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Disclose video content`)
};

export const tiktok_disclose_hint = /** @type {(inputs: Tiktok_Disclose_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Turn this on if the video promotes yourself, a third party, or both.`)
};

export const tiktok_disclose_missing = /** @type {(inputs: Tiktok_Disclose_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You need to indicate if your content promotes yourself, a third party, or both.`)
};

export const tiktok_duet = /** @type {(inputs: Tiktok_DuetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Duet`)
};

export const tiktok_interactions = /** @type {(inputs: Tiktok_InteractionsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Allow viewers to`)
};

export const tiktok_label_paid = /** @type {(inputs: Tiktok_Label_PaidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your photo/video will be labeled as “Paid partnership”.`)
};

export const tiktok_label_promotional = /** @type {(inputs: Tiktok_Label_PromotionalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your photo/video will be labeled as “Promotional content”.`)
};

export const tiktok_music_consent = /** @type {(inputs: Tiktok_Music_ConsentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`By posting, you agree to TikTok's Music Usage Confirmation.`)
};

export const tiktok_music_link = /** @type {(inputs: Tiktok_Music_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Music Usage Confirmation`)
};

export const tiktok_panel_title = /** @type {(inputs: Tiktok_Panel_TitleInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`TikTok: ${i?.channel}`)
};

export const tiktok_posting_as = /** @type {(inputs: Tiktok_Posting_AsInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Posting as ${i?.nickname}`)
};

export const tiktok_privacy = /** @type {(inputs: Tiktok_PrivacyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Who can watch this video`)
};

export const tiktok_privacy_followers = /** @type {(inputs: Tiktok_Privacy_FollowersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Followers`)
};

export const tiktok_privacy_friends = /** @type {(inputs: Tiktok_Privacy_FriendsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Friends`)
};

export const tiktok_privacy_only_me = /** @type {(inputs: Tiktok_Privacy_Only_MeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Only me`)
};

export const tiktok_privacy_public = /** @type {(inputs: Tiktok_Privacy_PublicInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Everyone`)
};

export const tiktok_private_until_audit = /** @type {(inputs: Tiktok_Private_Until_AuditInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Until TikTok audits this server's app, posts are visible only to their creator.`)
};

export const tiktok_processing = /** @type {(inputs: Tiktok_ProcessingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`After it's sent, it may take a few minutes for the video to process and show on the TikTok profile.`)
};

export const tiktok_retry = /** @type {(inputs: Tiktok_RetryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Try again`)
};

export const tiktok_stitch = /** @type {(inputs: Tiktok_StitchInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stitch`)
};

export const tiktok_turned_off = /** @type {(inputs: Tiktok_Turned_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Turned off in your TikTok settings`)
};

export const tiktok_unreachable = /** @type {(inputs: Tiktok_UnreachableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`TikTok can't be reached right now.`)
};

export const tiktok_your_brand = /** @type {(inputs: Tiktok_Your_BrandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your brand`)
};

export const tiktok_your_brand_hint = /** @type {(inputs: Tiktok_Your_Brand_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You're promoting yourself or your own business.`)
};

export const video_cleared = /** @type {(inputs: Video_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video deleted after publishing`)
};

export const warning_direction = /** @type {(inputs: Warning_DirectionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hidden marks change the order in which the text is shown. It may read differently from how it is written.`)
};

export const warning_hidden = /** @type {(inputs: Warning_HiddenInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`The text has ${i?.count} character you can't see.`);
	if (countPlural === "other") return /** @type {LocalizedString} */ (`The text has ${i?.count} characters you can't see.`);
	return /** @type {LocalizedString} */ ("warning_hidden");
};

export const warning_hidden_text = /** @type {(inputs: Warning_Hidden_TextInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`They spell out: ${i?.text}`)
};

export const warning_incomplete = /** @type {(inputs: Warning_IncompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Part of the content couldn't be checked. Read it carefully.`)
};

export const warning_link_credentials = /** @type {(inputs: Warning_Link_CredentialsInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.host}: the address starts with another name, but leads here.`)
};

export const warning_link_encoded = /** @type {(inputs: Warning_Link_EncodedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.host}: the address is written in code and may show as a different name.`)
};

export const warning_link_ip_address = /** @type {(inputs: Warning_Link_Ip_AddressInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.host}: the link leads to a numeric address instead of a site name.`)
};

export const warning_link_lookalike = /** @type {(inputs: Warning_Link_LookalikeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.host}: the address uses characters that look like other letters.`)
};

export const warning_link_malformed = /** @type {(inputs: Warning_Link_MalformedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.host}: the address is written incorrectly and may lead somewhere else.`)
};

export const warning_link_masked = /** @type {(inputs: Warning_Link_MaskedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.host}: the link text names a different site.`)
};

export const warning_links = /** @type {(inputs: Warning_LinksInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Links lead to:`)
};

export const warning_settings = /** @type {(inputs: Warning_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The network settings, which this page doesn't show, contain or may contain a link or hidden characters. Ask the sender about them.`)
};

export const warning_title = /** @type {(inputs: Warning_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Check this before you decide`)
};

export const workspace_label = /** @type {(inputs: Workspace_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Workspace`)
};

export const write_retry = /** @type {(inputs: Write_RetryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Try again`)
};

export const write_retry_safe = /** @type {(inputs: Write_Retry_SafeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Trying again won't do it twice.`)
};