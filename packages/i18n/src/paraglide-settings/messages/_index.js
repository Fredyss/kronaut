import { getLocale, experimentalStaticLocale } from "../runtime.js"

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Factor_AppInputs */
/** @typedef {{}} Factor_App_NoneInputs */
/** @typedef {{}} Factor_App_OffInputs */
/** @typedef {{}} Factor_App_OnInputs */
/** @typedef {{}} Factor_Card_TitleInputs */
/** @typedef {{}} Factor_CodesInputs */
/** @typedef {{}} Factor_Codes_BodyInputs */
/** @typedef {{}} Factor_Codes_CopiedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Factor_Codes_LeftInputs */
/** @typedef {{}} Factor_Codes_SavedInputs */
/** @typedef {{}} Factor_Codes_TitleInputs */
/** @typedef {{}} Factor_ContinueInputs */
/** @typedef {{}} Factor_CopyInputs */
/** @typedef {{}} Factor_Copy_FailedInputs */
/** @typedef {{}} Factor_DoneInputs */
/** @typedef {{}} Factor_DownloadInputs */
/** @typedef {{}} Factor_IntroInputs */
/** @typedef {{}} Factor_LaterInputs */
/** @typedef {{}} Factor_Link_Open_BodyInputs */
/** @typedef {{}} Factor_Link_SendInputs */
/** @typedef {{}} Factor_Link_SentInputs */
/** @typedef {{}} Factor_Link_UnsentInputs */
/** @typedef {{}} Factor_Link_WaitInputs */
/** @typedef {{}} Factor_Link_WhyInputs */
/** @typedef {{}} Factor_Link_Wrong_PasswordInputs */
/** @typedef {{}} Factor_NeededInputs */
/** @typedef {{}} Factor_Open_AppInputs */
/** @typedef {{}} Factor_Qr_LabelInputs */
/** @typedef {{}} Factor_RemoveInputs */
/** @typedef {{}} Factor_Remove_BodyInputs */
/** @typedef {{}} Factor_Remove_LabelInputs */
/** @typedef {{}} Factor_RemovedInputs */
/** @typedef {{}} Factor_RenewInputs */
/** @typedef {{}} Factor_Renew_BodyInputs */
/** @typedef {{}} Factor_ReplaceInputs */
/** @typedef {{}} Factor_Replace_BodyInputs */
/** @typedef {{}} Factor_Replace_RightInputs */
/** @typedef {{}} Factor_Replace_TitleInputs */
/** @typedef {{}} Factor_Right_OverInputs */
/** @typedef {{}} Factor_ScanInputs */
/** @typedef {{}} Factor_Secret_LabelInputs */
/** @typedef {{}} Factor_Set_UpInputs */
/** @typedef {{}} Factor_Setup_ExpiredInputs */
/** @typedef {{}} Factor_TitleInputs */
/** @typedef {{}} Factor_Turn_OnInputs */
/** @typedef {{}} Settings_Account_TitleInputs */
/** @typedef {{}} Settings_Allow_ReviewersInputs */
/** @typedef {{}} Settings_Allow_Reviewers_HintInputs */
/** @typedef {{}} Settings_Allow_SelfInputs */
/** @typedef {{}} Settings_Api_Keys_NavInputs */
/** @typedef {{}} Settings_Approval_RequiredInputs */
/** @typedef {{}} Settings_Approvals_IntroInputs */
/** @typedef {{}} Settings_Approvals_TitleInputs */
/** @typedef {{ when: NonNullable<unknown> }} Settings_Assistant_ChangedInputs */
/** @typedef {{}} Settings_Assistant_IntroInputs */
/** @typedef {{}} Settings_Assistant_Kind_BrandInputs */
/** @typedef {{}} Settings_Assistant_Kind_Brand_WhatInputs */
/** @typedef {{}} Settings_Assistant_Kind_BriefInputs */
/** @typedef {{}} Settings_Assistant_Kind_Brief_WhatInputs */
/** @typedef {{}} Settings_Assistant_Kind_ChannelsInputs */
/** @typedef {{}} Settings_Assistant_Kind_Channels_WhatInputs */
/** @typedef {{}} Settings_Assistant_Kind_ImagesInputs */
/** @typedef {{}} Settings_Assistant_Kind_Images_WhatInputs */
/** @typedef {{}} Settings_Assistant_Kind_PostsInputs */
/** @typedef {{}} Settings_Assistant_Kind_Posts_WhatInputs */
/** @typedef {{}} Settings_Assistant_Kind_RewriteInputs */
/** @typedef {{}} Settings_Assistant_Kind_Rewrite_WhatInputs */
/** @typedef {{}} Settings_Assistant_Kind_TimesInputs */
/** @typedef {{}} Settings_Assistant_Kind_Times_WhatInputs */
/** @typedef {{}} Settings_Assistant_Know_ApprovalInputs */
/** @typedef {{}} Settings_Assistant_Know_CostInputs */
/** @typedef {{}} Settings_Assistant_Know_NamesInputs */
/** @typedef {{}} Settings_Assistant_Know_RetentionInputs */
/** @typedef {{}} Settings_Assistant_Know_Retention_LinkInputs */
/** @typedef {{}} Settings_Assistant_Know_TitleInputs */
/** @typedef {{}} Settings_Assistant_Not_ConfiguredInputs */
/** @typedef {{}} Settings_Assistant_OffInputs */
/** @typedef {{ when: NonNullable<unknown> }} Settings_Assistant_On_SinceInputs */
/** @typedef {{}} Settings_Assistant_OutdatedInputs */
/** @typedef {{}} Settings_Assistant_ReloadInputs */
/** @typedef {{}} Settings_Assistant_Sent_IntroInputs */
/** @typedef {{}} Settings_Assistant_Sent_TitleInputs */
/** @typedef {{}} Settings_Assistant_Sent_ToInputs */
/** @typedef {{}} Settings_Assistant_TitleInputs */
/** @typedef {{}} Settings_Assistant_Turn_OffInputs */
/** @typedef {{}} Settings_Assistant_Turn_OnInputs */
/** @typedef {{}} Settings_Assistant_Turned_OffInputs */
/** @typedef {{}} Settings_Assistant_Turned_OnInputs */
/** @typedef {{}} Settings_Brand_AddInputs */
/** @typedef {{}} Settings_Brand_ArchiveInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Brand_Archive_OfInputs */
/** @typedef {{}} Settings_Brand_ArchivedInputs */
/** @typedef {{}} Settings_Brand_Archived_DoneInputs */
/** @typedef {{ count: NonNullable<unknown> }} Settings_Brand_ChannelsInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Brand_CreatedInputs */
/** @typedef {{}} Settings_Brand_In_UseInputs */
/** @typedef {{}} Settings_Brand_List_IntroInputs */
/** @typedef {{}} Settings_Brand_List_TitleInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Brand_NameInputs */
/** @typedef {{}} Settings_Brand_Name_InvalidInputs */
/** @typedef {{}} Settings_Brand_Name_TakenInputs */
/** @typedef {{}} Settings_Brand_NewInputs */
/** @typedef {{}} Settings_Brand_OverrideInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Brand_Override_OfInputs */
/** @typedef {{}} Settings_Brand_Override_RemovedInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Brand_Policy_TitleInputs */
/** @typedef {{ count: NonNullable<unknown> }} Settings_Brand_RequiredInputs */
/** @typedef {{}} Settings_Brand_SavedInputs */
/** @typedef {{}} Settings_Brand_StrictestInputs */
/** @typedef {{}} Settings_Brand_UnarchiveInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Brand_Unarchive_OfInputs */
/** @typedef {{}} Settings_Brand_Unarchived_DoneInputs */
/** @typedef {{}} Settings_Brand_Uses_WorkspaceInputs */
/** @typedef {{}} Settings_Brands_EmptyInputs */
/** @typedef {{}} Settings_Brands_TitleInputs */
/** @typedef {{}} Settings_ConflictInputs */
/** @typedef {{}} Settings_DefaultsInputs */
/** @typedef {{}} Settings_Display_NameInputs */
/** @typedef {{}} Settings_Email_ApprovalsInputs */
/** @typedef {{}} Settings_Email_Approvals_HintInputs */
/** @typedef {{}} Settings_Email_ChannelsInputs */
/** @typedef {{}} Settings_Email_Channels_HintInputs */
/** @typedef {{}} Settings_Email_FailedInputs */
/** @typedef {{}} Settings_Email_FailuresInputs */
/** @typedef {{}} Settings_Email_Failures_HintInputs */
/** @typedef {{}} Settings_Email_TitleInputs */
/** @typedef {{}} Settings_Feed_ActiveInputs */
/** @typedef {{}} Settings_Feed_AddInputs */
/** @typedef {{}} Settings_Feed_CancelInputs */
/** @typedef {{}} Settings_Feed_Channel_GoneInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Settings_Feed_Channel_Manual_OnlyInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Settings_Feed_Channel_QueueInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Settings_Feed_Channel_UnsupportedInputs */
/** @typedef {{}} Settings_Feed_ChannelsInputs */
/** @typedef {{}} Settings_Feed_Channels_HintInputs */
/** @typedef {{}} Settings_Feed_Channels_Image_HintInputs */
/** @typedef {{}} Settings_Feed_CheckingInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Feed_DeleteInputs */
/** @typedef {{}} Settings_Feed_Delete_BodyInputs */
/** @typedef {{}} Settings_Feed_Delete_ConfirmInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Feed_Delete_TitleInputs */
/** @typedef {{}} Settings_Feed_DeletedInputs */
/** @typedef {{ channels: NonNullable<unknown>, network: NonNullable<unknown> }} Settings_Feed_Duplicate_TextInputs */
/** @typedef {{}} Settings_Feed_EditInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Feed_Edit_NamedInputs */
/** @typedef {{}} Settings_Feed_Edit_TitleInputs */
/** @typedef {{}} Settings_Feed_InvalidInputs */
/** @typedef {{}} Settings_Feed_KeepInputs */
/** @typedef {{ time: NonNullable<unknown> }} Settings_Feed_Last_CheckInputs */
/** @typedef {{ kind: NonNullable<unknown> }} Settings_Feed_Last_ErrorInputs */
/** @typedef {{}} Settings_Feed_LimitInputs */
/** @typedef {{}} Settings_Feed_ModeInputs */
/** @typedef {{}} Settings_Feed_Mode_DraftInputs */
/** @typedef {{}} Settings_Feed_Mode_QueueInputs */
/** @typedef {{}} Settings_Feed_NameInputs */
/** @typedef {{}} Settings_Feed_Name_InvalidInputs */
/** @typedef {{}} Settings_Feed_Never_CheckedInputs */
/** @typedef {{}} Settings_Feed_No_ChannelsInputs */
/** @typedef {{}} Settings_Feed_PauseInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Feed_Pause_NamedInputs */
/** @typedef {{ reason: NonNullable<unknown> }} Settings_Feed_PausedInputs */
/** @typedef {{}} Settings_Feed_Paused_ToastInputs */
/** @typedef {{}} Settings_Feed_Placeholder_LinkInputs */
/** @typedef {{}} Settings_Feed_Placeholder_SummaryInputs */
/** @typedef {{}} Settings_Feed_Placeholder_TitleInputs */
/** @typedef {{}} Settings_Feed_PlaceholdersInputs */
/** @typedef {{}} Settings_Feed_ResumeInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Feed_Resume_NamedInputs */
/** @typedef {{}} Settings_Feed_ResumedInputs */
/** @typedef {{}} Settings_Feed_SavedInputs */
/** @typedef {{}} Settings_Feed_TemplateInputs */
/** @typedef {{}} Settings_Feed_Template_InvalidInputs */
/** @typedef {{}} Settings_Feed_UnreachableInputs */
/** @typedef {{}} Settings_Feed_UrlInputs */
/** @typedef {{}} Settings_Feed_Url_InvalidInputs */
/** @typedef {{}} Settings_Feeds_EmptyInputs */
/** @typedef {{}} Settings_Feeds_IntroInputs */
/** @typedef {{}} Settings_Feeds_TitleInputs */
/** @typedef {{}} Settings_Group_AddInputs */
/** @typedef {{}} Settings_Group_CancelInputs */
/** @typedef {{ count: NonNullable<unknown> }} Settings_Group_ChannelsInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Group_CreatedInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Group_DeleteInputs */
/** @typedef {{}} Settings_Group_Delete_BodyInputs */
/** @typedef {{}} Settings_Group_Delete_ConfirmInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Group_Delete_TitleInputs */
/** @typedef {{}} Settings_Group_DeletedInputs */
/** @typedef {{}} Settings_Group_DoneInputs */
/** @typedef {{}} Settings_Group_KeepInputs */
/** @typedef {{}} Settings_Group_MembersInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Group_Members_OfInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Group_NameInputs */
/** @typedef {{}} Settings_Group_Name_InvalidInputs */
/** @typedef {{}} Settings_Group_Name_LabelInputs */
/** @typedef {{}} Settings_Group_Name_TakenInputs */
/** @typedef {{}} Settings_Group_NewInputs */
/** @typedef {{}} Settings_Group_No_ChannelsInputs */
/** @typedef {{}} Settings_Group_PresetInputs */
/** @typedef {{}} Settings_Group_Preset_AudienceInputs */
/** @typedef {{}} Settings_Group_Preset_BoardInputs */
/** @typedef {{}} Settings_Group_Preset_IntroInputs */
/** @typedef {{}} Settings_Group_Preset_KidsInputs */
/** @typedef {{}} Settings_Group_Preset_No_BoardsInputs */
/** @typedef {{}} Settings_Group_Preset_No_SettingsInputs */
/** @typedef {{}} Settings_Group_Preset_Not_KidsInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Group_Preset_OfInputs */
/** @typedef {{}} Settings_Group_Preset_Ping_EveryoneInputs */
/** @typedef {{}} Settings_Group_Preset_PrivateInputs */
/** @typedef {{}} Settings_Group_Preset_PublicInputs */
/** @typedef {{}} Settings_Group_Preset_SavedInputs */
/** @typedef {{}} Settings_Group_Preset_SilentInputs */
/** @typedef {{}} Settings_Group_Preset_TextInputs */
/** @typedef {{}} Settings_Group_Preset_Text_EmptyInputs */
/** @typedef {{}} Settings_Group_Preset_Text_GoneInputs */
/** @typedef {{}} Settings_Group_Preset_Text_NoneInputs */
/** @typedef {{}} Settings_Group_Preset_Text_UnavailableInputs */
/** @typedef {{}} Settings_Group_Preset_UnlistedInputs */
/** @typedef {{}} Settings_Group_Preset_UnsetInputs */
/** @typedef {{}} Settings_Group_Preset_VisibilityInputs */
/** @typedef {{}} Settings_Group_SavedInputs */
/** @typedef {{}} Settings_Groups_EmptyInputs */
/** @typedef {{}} Settings_Groups_IntroInputs */
/** @typedef {{}} Settings_Groups_TitleInputs */
/** @typedef {{}} Settings_In_App_NoteInputs */
/** @typedef {{}} Settings_Name_FailedInputs */
/** @typedef {{}} Settings_Name_SavedInputs */
/** @typedef {{}} Settings_Nav_LabelInputs */
/** @typedef {{}} Settings_Not_RequiredInputs */
/** @typedef {{}} Settings_Not_SetInputs */
/** @typedef {{}} Settings_Password_ChangeInputs */
/** @typedef {{}} Settings_Password_ChangedInputs */
/** @typedef {{}} Settings_Password_CurrentInputs */
/** @typedef {{}} Settings_Password_FailedInputs */
/** @typedef {{}} Settings_Password_IncorrectInputs */
/** @typedef {{}} Settings_Password_Or_Code_IncorrectInputs */
/** @typedef {{}} Settings_Password_RepeatInputs */
/** @typedef {{}} Settings_Policy_TitleInputs */
/** @typedef {{}} Settings_Preferences_TitleInputs */
/** @typedef {{}} Settings_Profile_TitleInputs */
/** @typedef {{}} Settings_Provider_Guides_HintInputs */
/** @typedef {{}} Settings_Provider_Guides_Hint_LinkInputs */
/** @typedef {{}} Settings_Read_OnlyInputs */
/** @typedef {{}} Settings_Required_ApprovalsInputs */
/** @typedef {{}} Settings_Review_Links_ActiveInputs */
/** @typedef {{}} Settings_Review_Links_Can_CommentInputs */
/** @typedef {{}} Settings_Review_Links_Can_DecideInputs */
/** @typedef {{}} Settings_Review_Links_Can_Decide_OnlyInputs */
/** @typedef {{}} Settings_Review_Links_EmptyInputs */
/** @typedef {{ when: NonNullable<unknown> }} Settings_Review_Links_EndedInputs */
/** @typedef {{}} Settings_Review_Links_ExpiredInputs */
/** @typedef {{}} Settings_Review_Links_IntroInputs */
/** @typedef {{}} Settings_Review_Links_KeepInputs */
/** @typedef {{ when: NonNullable<unknown> }} Settings_Review_Links_Last_OpenedInputs */
/** @typedef {{}} Settings_Review_Links_Never_OpenedInputs */
/** @typedef {{}} Settings_Review_Links_Not_AllowedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Settings_Review_Links_PostsInputs */
/** @typedef {{}} Settings_Review_Links_Read_OnlyInputs */
/** @typedef {{}} Settings_Review_Links_RevokeInputs */
/** @typedef {{}} Settings_Review_Links_Revoke_BodyInputs */
/** @typedef {{ who: NonNullable<unknown> }} Settings_Review_Links_Revoke_TitleInputs */
/** @typedef {{}} Settings_Review_Links_RevokedInputs */
/** @typedef {{ when: NonNullable<unknown> }} Settings_Review_Links_Revoked_AtInputs */
/** @typedef {{ who: NonNullable<unknown> }} Settings_Review_Links_Revoked_ToastInputs */
/** @typedef {{}} Settings_Review_Links_TitleInputs */
/** @typedef {{ when: NonNullable<unknown> }} Settings_Review_Links_UntilInputs */
/** @typedef {{}} Settings_SavedInputs */
/** @typedef {{}} Settings_Saved_Text_AddInputs */
/** @typedef {{}} Settings_Saved_Text_CancelInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Saved_Text_DeleteInputs */
/** @typedef {{}} Settings_Saved_Text_Delete_BodyInputs */
/** @typedef {{ count: NonNullable<unknown> }} Settings_Saved_Text_Delete_ChannelsInputs */
/** @typedef {{}} Settings_Saved_Text_Delete_ConfirmInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Saved_Text_Delete_TitleInputs */
/** @typedef {{}} Settings_Saved_Text_DeletedInputs */
/** @typedef {{}} Settings_Saved_Text_EditInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Saved_Text_Edit_NamedInputs */
/** @typedef {{}} Settings_Saved_Text_ExistsInputs */
/** @typedef {{}} Settings_Saved_Text_InvalidInputs */
/** @typedef {{}} Settings_Saved_Text_KeepInputs */
/** @typedef {{}} Settings_Saved_Text_LimitInputs */
/** @typedef {{}} Settings_Saved_Text_NameInputs */
/** @typedef {{}} Settings_Saved_Text_Name_InvalidInputs */
/** @typedef {{}} Settings_Saved_Text_SavedInputs */
/** @typedef {{}} Settings_Saved_Text_TextInputs */
/** @typedef {{}} Settings_Saved_Texts_EmptyInputs */
/** @typedef {{}} Settings_Saved_Texts_IntroInputs */
/** @typedef {{}} Settings_Saved_Texts_TitleInputs */
/** @typedef {{}} Settings_SavingInputs */
/** @typedef {{}} Settings_Short_Links_Api_KeyInputs */
/** @typedef {{}} Settings_Short_Links_Api_Key_InvalidInputs */
/** @typedef {{}} Settings_Short_Links_Api_Key_KeepInputs */
/** @typedef {{}} Settings_Short_Links_Api_Key_Keep_Base_UrlInputs */
/** @typedef {{}} Settings_Short_Links_Api_Key_MissingInputs */
/** @typedef {{}} Settings_Short_Links_Api_Key_RequiredInputs */
/** @typedef {{}} Settings_Short_Links_Api_Key_SetInputs */
/** @typedef {{}} Settings_Short_Links_Base_UrlInputs */
/** @typedef {{}} Settings_Short_Links_Base_Url_HintInputs */
/** @typedef {{}} Settings_Short_Links_Base_Url_InvalidInputs */
/** @typedef {{}} Settings_Short_Links_CancelInputs */
/** @typedef {{}} Settings_Short_Links_CheckingInputs */
/** @typedef {{}} Settings_Short_Links_ConflictInputs */
/** @typedef {{}} Settings_Short_Links_ConnectInputs */
/** @typedef {{}} Settings_Short_Links_Connect_TitleInputs */
/** @typedef {{}} Settings_Short_Links_ConnectedInputs */
/** @typedef {{}} Settings_Short_Links_Connected_TitleInputs */
/** @typedef {{}} Settings_Short_Links_DomainInputs */
/** @typedef {{}} Settings_Short_Links_Domain_InvalidInputs */
/** @typedef {{}} Settings_Short_Links_Domain_NoneInputs */
/** @typedef {{}} Settings_Short_Links_EditInputs */
/** @typedef {{}} Settings_Short_Links_Edit_TitleInputs */
/** @typedef {{}} Settings_Short_Links_IntroInputs */
/** @typedef {{}} Settings_Short_Links_KeepInputs */
/** @typedef {{}} Settings_Short_Links_ProviderInputs */
/** @typedef {{ provider: NonNullable<unknown> }} Settings_Short_Links_Provider_NameInputs */
/** @typedef {{}} Settings_Short_Links_RemoveInputs */
/** @typedef {{}} Settings_Short_Links_Remove_BodyInputs */
/** @typedef {{}} Settings_Short_Links_Remove_TitleInputs */
/** @typedef {{}} Settings_Short_Links_RemovedInputs */
/** @typedef {{}} Settings_Short_Links_SavedInputs */
/** @typedef {{}} Settings_Short_Links_TitleInputs */
/** @typedef {{}} Settings_Short_Links_UnauthorizedInputs */
/** @typedef {{}} Settings_Short_Links_UnreachableInputs */
/** @typedef {{}} Settings_Source_Code_LinkInputs */
/** @typedef {{}} Settings_Style_ArchivedInputs */
/** @typedef {{}} Settings_Style_BackInputs */
/** @typedef {{}} Settings_Style_ChangedInputs */
/** @typedef {{}} Settings_Style_Color_AccentInputs */
/** @typedef {{}} Settings_Style_Color_DarkInputs */
/** @typedef {{}} Settings_Style_Color_InvalidInputs */
/** @typedef {{}} Settings_Style_Color_LightInputs */
/** @typedef {{}} Settings_Style_Color_MainInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Style_Color_PickInputs */
/** @typedef {{}} Settings_Style_ColorsInputs */
/** @typedef {{}} Settings_Style_Example_DateInputs */
/** @typedef {{}} Settings_Style_Example_FactInputs */
/** @typedef {{}} Settings_Style_Example_HeadlineInputs */
/** @typedef {{}} Settings_Style_Example_LabelInputs */
/** @typedef {{}} Settings_Style_Example_NameInputs */
/** @typedef {{}} Settings_Style_Example_NumberInputs */
/** @typedef {{}} Settings_Style_Example_PlaceInputs */
/** @typedef {{}} Settings_Style_Example_Point1Inputs */
/** @typedef {{}} Settings_Style_Example_Point2Inputs */
/** @typedef {{}} Settings_Style_Example_Point3Inputs */
/** @typedef {{}} Settings_Style_Example_PriceInputs */
/** @typedef {{}} Settings_Style_Example_ProductInputs */
/** @typedef {{}} Settings_Style_Example_QuoteInputs */
/** @typedef {{}} Settings_Style_Example_RoleInputs */
/** @typedef {{}} Settings_Style_Example_TextInputs */
/** @typedef {{}} Settings_Style_Example_TitleInputs */
/** @typedef {{}} Settings_Style_Font_HeadingInputs */
/** @typedef {{}} Settings_Style_Font_TextInputs */
/** @typedef {{}} Settings_Style_FontsInputs */
/** @typedef {{}} Settings_Style_IntroInputs */
/** @typedef {{}} Settings_Style_Layout_EventInputs */
/** @typedef {{}} Settings_Style_Layout_HeadlineInputs */
/** @typedef {{}} Settings_Style_Layout_ListInputs */
/** @typedef {{}} Settings_Style_Layout_NumberInputs */
/** @typedef {{}} Settings_Style_Layout_PhotoInputs */
/** @typedef {{}} Settings_Style_Layout_ProductInputs */
/** @typedef {{}} Settings_Style_Layout_QuoteInputs */
/** @typedef {{}} Settings_Style_LayoutsInputs */
/** @typedef {{}} Settings_Style_Layouts_HintInputs */
/** @typedef {{}} Settings_Style_Layouts_MissingInputs */
/** @typedef {{}} Settings_Style_Leave_BodyInputs */
/** @typedef {{}} Settings_Style_Leave_ConfirmInputs */
/** @typedef {{}} Settings_Style_Leave_KeepInputs */
/** @typedef {{}} Settings_Style_Leave_TitleInputs */
/** @typedef {{}} Settings_Style_LogoInputs */
/** @typedef {{}} Settings_Style_Logo_BrokenInputs */
/** @typedef {{}} Settings_Style_Logo_EmptyInputs */
/** @typedef {{}} Settings_Style_Logo_HintInputs */
/** @typedef {{}} Settings_Style_Logo_ManyInputs */
/** @typedef {{}} Settings_Style_Logo_MissingInputs */
/** @typedef {{}} Settings_Style_Logo_NarrowInputs */
/** @typedef {{}} Settings_Style_Logo_NoneInputs */
/** @typedef {{}} Settings_Style_Logo_On_DarkInputs */
/** @typedef {{}} Settings_Style_Logo_On_LightInputs */
/** @typedef {{}} Settings_Style_Logo_PixelsInputs */
/** @typedef {{}} Settings_Style_Logo_RemoveInputs */
/** @typedef {{}} Settings_Style_Logo_ReplaceInputs */
/** @typedef {{}} Settings_Style_Logo_SizeInputs */
/** @typedef {{}} Settings_Style_Logo_TypeInputs */
/** @typedef {{}} Settings_Style_Logo_UploadInputs */
/** @typedef {{}} Settings_Style_Logo_UploadingInputs */
/** @typedef {{}} Settings_Style_OpenInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Style_Open_OfInputs */
/** @typedef {{}} Settings_Style_PreviewInputs */
/** @typedef {{}} Settings_Style_Preview_AltInputs */
/** @typedef {{}} Settings_Style_Preview_BackgroundInputs */
/** @typedef {{}} Settings_Style_Preview_Background_AutoInputs */
/** @typedef {{}} Settings_Style_Preview_ContrastInputs */
/** @typedef {{}} Settings_Style_Preview_FailedInputs */
/** @typedef {{}} Settings_Style_Preview_FixInputs */
/** @typedef {{}} Settings_Style_Preview_LayoutInputs */
/** @typedef {{}} Settings_Style_Preview_No_LogoInputs */
/** @typedef {{}} Settings_Style_ReloadInputs */
/** @typedef {{ number: NonNullable<unknown> }} Settings_Style_SampleInputs */
/** @typedef {{}} Settings_Style_Sample_AddInputs */
/** @typedef {{ number: NonNullable<unknown> }} Settings_Style_Sample_RemoveInputs */
/** @typedef {{}} Settings_Style_SamplesInputs */
/** @typedef {{}} Settings_Style_SaveInputs */
/** @typedef {{}} Settings_Style_SavedInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Style_TitleInputs */
/** @typedef {{}} Settings_Style_ToneInputs */
/** @typedef {{}} Settings_Style_Tone_AvoidInputs */
/** @typedef {{}} Settings_Style_Tone_DescriptionInputs */
/** @typedef {{}} Settings_Style_Tone_HintInputs */
/** @typedef {{}} Settings_Style_Tone_UseInputs */
/** @typedef {{}} Settings_Style_UnknownInputs */
/** @typedef {{ colors: NonNullable<unknown> }} Settings_Style_UnreadableInputs */
/** @typedef {{}} Settings_Style_Words_HintInputs */
/** @typedef {{ words: NonNullable<unknown>, characters: NonNullable<unknown> }} Settings_Style_Words_LimitInputs */
/** @typedef {{}} Settings_System_TitleInputs */
/** @typedef {{ color: NonNullable<unknown> }} Settings_Tag_ColorInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Tag_Color_OfInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Tag_DeleteInputs */
/** @typedef {{ count: NonNullable<unknown> }} Settings_Tag_Delete_BodyInputs */
/** @typedef {{}} Settings_Tag_Delete_ConfirmInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Tag_Delete_TitleInputs */
/** @typedef {{}} Settings_Tag_DeletedInputs */
/** @typedef {{}} Settings_Tag_KeepInputs */
/** @typedef {{ name: NonNullable<unknown> }} Settings_Tag_NameInputs */
/** @typedef {{ count: NonNullable<unknown> }} Settings_Tag_PostsInputs */
/** @typedef {{}} Settings_Tag_SavedInputs */
/** @typedef {{}} Settings_Tags_EmptyInputs */
/** @typedef {{}} Settings_Tags_IntroInputs */
/** @typedef {{}} Settings_Tags_TitleInputs */
/** @typedef {{}} Settings_ThemeInputs */
/** @typedef {{}} Settings_ToleranceInputs */
/** @typedef {{}} Settings_Webhooks_NavInputs */
/** @typedef {{ provider: NonNullable<unknown> }} Settings_Workspace_Apps_Active_NoteInputs */
/** @typedef {{}} Settings_Workspace_Apps_BotInputs */
/** @typedef {{ provider: NonNullable<unknown> }} Settings_Workspace_Apps_Bot_Active_NoteInputs */
/** @typedef {{}} Settings_Workspace_Apps_Bot_ChangedInputs */
/** @typedef {{ provider: NonNullable<unknown> }} Settings_Workspace_Apps_Bot_IntroInputs */
/** @typedef {{ provider: NonNullable<unknown> }} Settings_Workspace_Apps_Bot_MisconfiguredInputs */
/** @typedef {{}} Settings_Workspace_Apps_Bot_SaveInputs */
/** @typedef {{}} Settings_Workspace_Apps_Bot_SavedInputs */
/** @typedef {{}} Settings_Workspace_Apps_Bot_Step_AdminInputs */
/** @typedef {{}} Settings_Workspace_Apps_Bot_Step_ChannelInputs */
/** @typedef {{ provider: NonNullable<unknown> }} Settings_Workspace_Apps_Bot_Step_CreateInputs */
/** @typedef {{}} Settings_Workspace_Apps_Bot_Step_TokenInputs */
/** @typedef {{}} Settings_Workspace_Apps_Bot_TakenInputs */
/** @typedef {{}} Settings_Workspace_Apps_Bot_TokenInputs */
/** @typedef {{}} Settings_Workspace_Apps_Bot_Token_InvalidInputs */
/** @typedef {{}} Settings_Workspace_Apps_CallbackInputs */
/** @typedef {{ provider: NonNullable<unknown> }} Settings_Workspace_Apps_Callback_HintInputs */
/** @typedef {{}} Settings_Workspace_Apps_CancelInputs */
/** @typedef {{}} Settings_Workspace_Apps_Client_IdInputs */
/** @typedef {{}} Settings_Workspace_Apps_Client_Id_InvalidInputs */
/** @typedef {{}} Settings_Workspace_Apps_Client_Id_TakenInputs */
/** @typedef {{}} Settings_Workspace_Apps_Client_SecretInputs */
/** @typedef {{}} Settings_Workspace_Apps_Client_Secret_InvalidInputs */
/** @typedef {{}} Settings_Workspace_Apps_DisableInputs */
/** @typedef {{ provider: NonNullable<unknown> }} Settings_Workspace_Apps_Disable_BodyInputs */
/** @typedef {{}} Settings_Workspace_Apps_Disable_TitleInputs */
/** @typedef {{}} Settings_Workspace_Apps_DisabledInputs */
/** @typedef {{}} Settings_Workspace_Apps_ExistsInputs */
/** @typedef {{ provider: NonNullable<unknown> }} Settings_Workspace_Apps_InstanceInputs */
/** @typedef {{}} Settings_Workspace_Apps_IntroInputs */
/** @typedef {{}} Settings_Workspace_Apps_KeepInputs */
/** @typedef {{ provider: NonNullable<unknown> }} Settings_Workspace_Apps_MisconfiguredInputs */
/** @typedef {{}} Settings_Workspace_Apps_NavInputs */
/** @typedef {{}} Settings_Workspace_Apps_New_SecretInputs */
/** @typedef {{}} Settings_Workspace_Apps_New_TokenInputs */
/** @typedef {{}} Settings_Workspace_Apps_NoneInputs */
/** @typedef {{}} Settings_Workspace_Apps_Not_SupportedInputs */
/** @typedef {{ provider: NonNullable<unknown> }} Settings_Workspace_Apps_Own_HintInputs */
/** @typedef {{}} Settings_Workspace_Apps_RegisterInputs */
/** @typedef {{}} Settings_Workspace_Apps_RegisteredInputs */
/** @typedef {{}} Settings_Workspace_Apps_ReplaceInputs */
/** @typedef {{}} Settings_Workspace_Apps_Replace_TokenInputs */
/** @typedef {{}} Settings_Workspace_Apps_Save_SecretInputs */
/** @typedef {{}} Settings_Workspace_Apps_Secret_ReplacedInputs */
/** @typedef {{}} Settings_Workspace_Apps_StatusInputs */
/** @typedef {{}} Settings_Workspace_Apps_Status_ActiveInputs */
/** @typedef {{}} Settings_Workspace_Apps_Status_MisconfiguredInputs */
/** @typedef {{}} Settings_Workspace_Apps_TitleInputs */
/** @typedef {{ when: NonNullable<unknown> }} Settings_Workspace_Data_AskedInputs */
/** @typedef {{ who: NonNullable<unknown>, when: NonNullable<unknown> }} Settings_Workspace_Data_Asked_ByInputs */
/** @typedef {{}} Settings_Workspace_Data_Being_MadeInputs */
/** @typedef {{}} Settings_Workspace_Data_ConflictInputs */
/** @typedef {{}} Settings_Workspace_Data_ContentsInputs */
/** @typedef {{}} Settings_Workspace_Data_DeleteInputs */
/** @typedef {{}} Settings_Workspace_Data_Delete_BodyInputs */
/** @typedef {{}} Settings_Workspace_Data_Delete_TitleInputs */
/** @typedef {{}} Settings_Workspace_Data_DeletedInputs */
/** @typedef {{}} Settings_Workspace_Data_DownloadInputs */
/** @typedef {{}} Settings_Workspace_Data_ExpiredInputs */
/** @typedef {{}} Settings_Workspace_Data_ExportInputs */
/** @typedef {{}} Settings_Workspace_Data_FailedInputs */
/** @typedef {{}} Settings_Workspace_Data_Failed_InternalInputs */
/** @typedef {{}} Settings_Workspace_Data_Failed_No_SpaceInputs */
/** @typedef {{}} Settings_Workspace_Data_Failed_Timed_OutInputs */
/** @typedef {{}} Settings_Workspace_Data_GoneInputs */
/** @typedef {{}} Settings_Workspace_Data_IntroInputs */
/** @typedef {{}} Settings_Workspace_Data_KeepInputs */
/** @typedef {{}} Settings_Workspace_Data_ListInputs */
/** @typedef {{}} Settings_Workspace_Data_MakeInputs */
/** @typedef {{}} Settings_Workspace_Data_Owners_OnlyInputs */
/** @typedef {{}} Settings_Workspace_Data_PasswordInputs */
/** @typedef {{}} Settings_Workspace_Data_PersonalInputs */
/** @typedef {{}} Settings_Workspace_Data_ReadyInputs */
/** @typedef {{}} Settings_Workspace_Data_RetryInputs */
/** @typedef {{}} Settings_Workspace_Data_RulesInputs */
/** @typedef {{}} Settings_Workspace_Data_StartedInputs */
/** @typedef {{}} Settings_Workspace_Data_TitleInputs */
/** @typedef {{}} Settings_Workspace_Data_Too_ManyInputs */
/** @typedef {{ size: NonNullable<unknown>, when: NonNullable<unknown> }} Settings_Workspace_Data_UntilInputs */
/** @typedef {{}} Theme_Option_DarkInputs */
/** @typedef {{}} Theme_Option_LightInputs */
/** @typedef {{}} Theme_Option_SystemInputs */
import * as __en from "./en.js"
import * as __sk from "./sk.js"
import * as __cs from "./cs.js"
/**
* | output |
* | --- |
* | "Authenticator app" |
*
* @param {Factor_AppInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_app = /** @type {((inputs?: Factor_AppInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_AppInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_app(inputs)
	if (locale === "cs") return __cs.factor_app(inputs)
	return __en.factor_app(inputs)
});
/**
* | output |
* | --- |
* | "Your password alone opens your account. Add an authenticator app, so a stolen password isn't enough." |
*
* @param {Factor_App_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_app_none = /** @type {((inputs?: Factor_App_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_App_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_app_none(inputs)
	if (locale === "cs") return __cs.factor_app_none(inputs)
	return __en.factor_app_none(inputs)
});
/**
* | output |
* | --- |
* | "Switched off after too many wrong codes. Signing in with a recovery code switches it back on." |
*
* @param {Factor_App_OffInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_app_off = /** @type {((inputs?: Factor_App_OffInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_App_OffInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_app_off(inputs)
	if (locale === "cs") return __cs.factor_app_off(inputs)
	return __en.factor_app_off(inputs)
});
/**
* | output |
* | --- |
* | "On. Signing in needs a code from your app." |
*
* @param {Factor_App_OnInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_app_on = /** @type {((inputs?: Factor_App_OnInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_App_OnInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_app_on(inputs)
	if (locale === "cs") return __cs.factor_app_on(inputs)
	return __en.factor_app_on(inputs)
});
/**
* | output |
* | --- |
* | "Second step of signing in" |
*
* @param {Factor_Card_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_card_title = /** @type {((inputs?: Factor_Card_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Card_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_card_title(inputs)
	if (locale === "cs") return __cs.factor_card_title(inputs)
	return __en.factor_card_title(inputs)
});
/**
* | output |
* | --- |
* | "Recovery codes" |
*
* @param {Factor_CodesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_codes = /** @type {((inputs?: Factor_CodesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_CodesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_codes(inputs)
	if (locale === "cs") return __cs.factor_codes(inputs)
	return __en.factor_codes(inputs)
});
/**
* | output |
* | --- |
* | "If you lose your phone, one of these codes gets you in. Each works once. You won't see them again, so keep them somewhere safe, away from your phone." |
*
* @param {Factor_Codes_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_codes_body = /** @type {((inputs?: Factor_Codes_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Codes_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_codes_body(inputs)
	if (locale === "cs") return __cs.factor_codes_body(inputs)
	return __en.factor_codes_body(inputs)
});
/**
* | output |
* | --- |
* | "Recovery codes copied" |
*
* @param {Factor_Codes_CopiedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_codes_copied = /** @type {((inputs?: Factor_Codes_CopiedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Codes_CopiedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_codes_copied(inputs)
	if (locale === "cs") return __cs.factor_codes_copied(inputs)
	return __en.factor_codes_copied(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} code left" |
* | * | "{count} codes left" |
*
* @param {Factor_Codes_LeftInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_codes_left = /** @type {((inputs: Factor_Codes_LeftInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Codes_LeftInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_codes_left(inputs)
	if (locale === "cs") return __cs.factor_codes_left(inputs)
	return __en.factor_codes_left(inputs)
});
/**
* | output |
* | --- |
* | "I saved them" |
*
* @param {Factor_Codes_SavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_codes_saved = /** @type {((inputs?: Factor_Codes_SavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Codes_SavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_codes_saved(inputs)
	if (locale === "cs") return __cs.factor_codes_saved(inputs)
	return __en.factor_codes_saved(inputs)
});
/**
* | output |
* | --- |
* | "Save your recovery codes" |
*
* @param {Factor_Codes_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_codes_title = /** @type {((inputs?: Factor_Codes_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Codes_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_codes_title(inputs)
	if (locale === "cs") return __cs.factor_codes_title(inputs)
	return __en.factor_codes_title(inputs)
});
/**
* | output |
* | --- |
* | "Continue" |
*
* @param {Factor_ContinueInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_continue = /** @type {((inputs?: Factor_ContinueInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_ContinueInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_continue(inputs)
	if (locale === "cs") return __cs.factor_continue(inputs)
	return __en.factor_continue(inputs)
});
/**
* | output |
* | --- |
* | "Copy" |
*
* @param {Factor_CopyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_copy = /** @type {((inputs?: Factor_CopyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_CopyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_copy(inputs)
	if (locale === "cs") return __cs.factor_copy(inputs)
	return __en.factor_copy(inputs)
});
/**
* | output |
* | --- |
* | "Copying failed. Select the codes and copy them yourself." |
*
* @param {Factor_Copy_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_copy_failed = /** @type {((inputs?: Factor_Copy_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Copy_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_copy_failed(inputs)
	if (locale === "cs") return __cs.factor_copy_failed(inputs)
	return __en.factor_copy_failed(inputs)
});
/**
* | output |
* | --- |
* | "Done" |
*
* @param {Factor_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_done = /** @type {((inputs?: Factor_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_done(inputs)
	if (locale === "cs") return __cs.factor_done(inputs)
	return __en.factor_done(inputs)
});
/**
* | output |
* | --- |
* | "Download" |
*
* @param {Factor_DownloadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_download = /** @type {((inputs?: Factor_DownloadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_DownloadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_download(inputs)
	if (locale === "cs") return __cs.factor_download(inputs)
	return __en.factor_download(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut will ask for a code from an app on your phone when you sign in. Have an authenticator app ready. It takes about two minutes." |
*
* @param {Factor_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_intro = /** @type {((inputs?: Factor_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_intro(inputs)
	if (locale === "cs") return __cs.factor_intro(inputs)
	return __en.factor_intro(inputs)
});
/**
* | output |
* | --- |
* | "Not now" |
*
* @param {Factor_LaterInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_later = /** @type {((inputs?: Factor_LaterInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_LaterInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_later(inputs)
	if (locale === "cs") return __cs.factor_later(inputs)
	return __en.factor_later(inputs)
});
/**
* | output |
* | --- |
* | "Enter your Kronaut password to go on." |
*
* @param {Factor_Link_Open_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_link_open_body = /** @type {((inputs?: Factor_Link_Open_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Link_Open_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_link_open_body(inputs)
	if (locale === "cs") return __cs.factor_link_open_body(inputs)
	return __en.factor_link_open_body(inputs)
});
/**
* | output |
* | --- |
* | "Email me the link" |
*
* @param {Factor_Link_SendInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_link_send = /** @type {((inputs?: Factor_Link_SendInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Link_SendInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_link_send(inputs)
	if (locale === "cs") return __cs.factor_link_send(inputs)
	return __en.factor_link_send(inputs)
});
/**
* | output |
* | --- |
* | "We sent it. Open the link within 15 minutes and enter your password." |
*
* @param {Factor_Link_SentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_link_sent = /** @type {((inputs?: Factor_Link_SentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Link_SentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_link_sent(inputs)
	if (locale === "cs") return __cs.factor_link_sent(inputs)
	return __en.factor_link_sent(inputs)
});
/**
* | output |
* | --- |
* | "The email wasn't sent. Try again in a minute, or ask the person who runs this Kronaut for a setup link." |
*
* @param {Factor_Link_UnsentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_link_unsent = /** @type {((inputs?: Factor_Link_UnsentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Link_UnsentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_link_unsent(inputs)
	if (locale === "cs") return __cs.factor_link_unsent(inputs)
	return __en.factor_link_unsent(inputs)
});
/**
* | output |
* | --- |
* | "A link was just sent. You can ask for another one in a minute." |
*
* @param {Factor_Link_WaitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_link_wait = /** @type {((inputs?: Factor_Link_WaitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Link_WaitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_link_wait(inputs)
	if (locale === "cs") return __cs.factor_link_wait(inputs)
	return __en.factor_link_wait(inputs)
});
/**
* | output |
* | --- |
* | "To make sure it's you, the setup starts from a link in your email." |
*
* @param {Factor_Link_WhyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_link_why = /** @type {((inputs?: Factor_Link_WhyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Link_WhyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_link_why(inputs)
	if (locale === "cs") return __cs.factor_link_why(inputs)
	return __en.factor_link_why(inputs)
});
/**
* | output |
* | --- |
* | "The password is incorrect." |
*
* @param {Factor_Link_Wrong_PasswordInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_link_wrong_password = /** @type {((inputs?: Factor_Link_Wrong_PasswordInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Link_Wrong_PasswordInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_link_wrong_password(inputs)
	if (locale === "cs") return __cs.factor_link_wrong_password(inputs)
	return __en.factor_link_wrong_password(inputs)
});
/**
* | output |
* | --- |
* | "Your role needs the second step, so you can replace the app but not remove it." |
*
* @param {Factor_NeededInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_needed = /** @type {((inputs?: Factor_NeededInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_NeededInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_needed(inputs)
	if (locale === "cs") return __cs.factor_needed(inputs)
	return __en.factor_needed(inputs)
});
/**
* | output |
* | --- |
* | "Open in an app on this phone" |
*
* @param {Factor_Open_AppInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_open_app = /** @type {((inputs?: Factor_Open_AppInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Open_AppInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_open_app(inputs)
	if (locale === "cs") return __cs.factor_open_app(inputs)
	return __en.factor_open_app(inputs)
});
/**
* | output |
* | --- |
* | "QR code for your authenticator app" |
*
* @param {Factor_Qr_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_qr_label = /** @type {((inputs?: Factor_Qr_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Qr_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_qr_label(inputs)
	if (locale === "cs") return __cs.factor_qr_label(inputs)
	return __en.factor_qr_label(inputs)
});
/**
* | output |
* | --- |
* | "Remove the app" |
*
* @param {Factor_RemoveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_remove = /** @type {((inputs?: Factor_RemoveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_RemoveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_remove(inputs)
	if (locale === "cs") return __cs.factor_remove(inputs)
	return __en.factor_remove(inputs)
});
/**
* | output |
* | --- |
* | "Your password alone will open your account again. Your recovery codes are deleted, and other devices are signed out." |
*
* @param {Factor_Remove_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_remove_body = /** @type {((inputs?: Factor_Remove_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Remove_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_remove_body(inputs)
	if (locale === "cs") return __cs.factor_remove_body(inputs)
	return __en.factor_remove_body(inputs)
});
/**
* | output |
* | --- |
* | "Go back to the password alone" |
*
* @param {Factor_Remove_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_remove_label = /** @type {((inputs?: Factor_Remove_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Remove_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_remove_label(inputs)
	if (locale === "cs") return __cs.factor_remove_label(inputs)
	return __en.factor_remove_label(inputs)
});
/**
* | output |
* | --- |
* | "Authenticator app removed. Other devices were signed out." |
*
* @param {Factor_RemovedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_removed = /** @type {((inputs?: Factor_RemovedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_RemovedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_removed(inputs)
	if (locale === "cs") return __cs.factor_removed(inputs)
	return __en.factor_removed(inputs)
});
/**
* | output |
* | --- |
* | "Make new codes" |
*
* @param {Factor_RenewInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_renew = /** @type {((inputs?: Factor_RenewInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_RenewInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_renew(inputs)
	if (locale === "cs") return __cs.factor_renew(inputs)
	return __en.factor_renew(inputs)
});
/**
* | output |
* | --- |
* | "You get ten new recovery codes. The old ones stop working." |
*
* @param {Factor_Renew_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_renew_body = /** @type {((inputs?: Factor_Renew_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Renew_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_renew_body(inputs)
	if (locale === "cs") return __cs.factor_renew_body(inputs)
	return __en.factor_renew_body(inputs)
});
/**
* | output |
* | --- |
* | "Replace" |
*
* @param {Factor_ReplaceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_replace = /** @type {((inputs?: Factor_ReplaceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_ReplaceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_replace(inputs)
	if (locale === "cs") return __cs.factor_replace(inputs)
	return __en.factor_replace(inputs)
});
/**
* | output |
* | --- |
* | "Enter your password and a code from the app you use now. Your old app and your old recovery codes work until you finish." |
*
* @param {Factor_Replace_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_replace_body = /** @type {((inputs?: Factor_Replace_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Replace_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_replace_body(inputs)
	if (locale === "cs") return __cs.factor_replace_body(inputs)
	return __en.factor_replace_body(inputs)
});
/**
* | output |
* | --- |
* | "You signed in with a recovery code, so you can set up a new app now. The old one stops working when you finish." |
*
* @param {Factor_Replace_RightInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_replace_right = /** @type {((inputs?: Factor_Replace_RightInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Replace_RightInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_replace_right(inputs)
	if (locale === "cs") return __cs.factor_replace_right(inputs)
	return __en.factor_replace_right(inputs)
});
/**
* | output |
* | --- |
* | "Replace your authenticator app" |
*
* @param {Factor_Replace_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_replace_title = /** @type {((inputs?: Factor_Replace_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Replace_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_replace_title(inputs)
	if (locale === "cs") return __cs.factor_replace_title(inputs)
	return __en.factor_replace_title(inputs)
});
/**
* | output |
* | --- |
* | "The time to set it up is over. Ask for a new link." |
*
* @param {Factor_Right_OverInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_right_over = /** @type {((inputs?: Factor_Right_OverInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Right_OverInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_right_over(inputs)
	if (locale === "cs") return __cs.factor_right_over(inputs)
	return __en.factor_right_over(inputs)
});
/**
* | output |
* | --- |
* | "Scan this with your authenticator app, then enter the code it shows." |
*
* @param {Factor_ScanInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_scan = /** @type {((inputs?: Factor_ScanInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_ScanInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_scan(inputs)
	if (locale === "cs") return __cs.factor_scan(inputs)
	return __en.factor_scan(inputs)
});
/**
* | output |
* | --- |
* | "Can't scan it? Enter this key in the app:" |
*
* @param {Factor_Secret_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_secret_label = /** @type {((inputs?: Factor_Secret_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Secret_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_secret_label(inputs)
	if (locale === "cs") return __cs.factor_secret_label(inputs)
	return __en.factor_secret_label(inputs)
});
/**
* | output |
* | --- |
* | "Set up" |
*
* @param {Factor_Set_UpInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_set_up = /** @type {((inputs?: Factor_Set_UpInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Set_UpInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_set_up(inputs)
	if (locale === "cs") return __cs.factor_set_up(inputs)
	return __en.factor_set_up(inputs)
});
/**
* | output |
* | --- |
* | "The setup has expired. Start again." |
*
* @param {Factor_Setup_ExpiredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_setup_expired = /** @type {((inputs?: Factor_Setup_ExpiredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Setup_ExpiredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_setup_expired(inputs)
	if (locale === "cs") return __cs.factor_setup_expired(inputs)
	return __en.factor_setup_expired(inputs)
});
/**
* | output |
* | --- |
* | "Add a second step" |
*
* @param {Factor_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_title = /** @type {((inputs?: Factor_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_title(inputs)
	if (locale === "cs") return __cs.factor_title(inputs)
	return __en.factor_title(inputs)
});
/**
* | output |
* | --- |
* | "Turn on" |
*
* @param {Factor_Turn_OnInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const factor_turn_on = /** @type {((inputs?: Factor_Turn_OnInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Factor_Turn_OnInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.factor_turn_on(inputs)
	if (locale === "cs") return __cs.factor_turn_on(inputs)
	return __en.factor_turn_on(inputs)
});
/**
* | output |
* | --- |
* | "Account" |
*
* @param {Settings_Account_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_account_title = /** @type {((inputs?: Settings_Account_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Account_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_account_title(inputs)
	if (locale === "cs") return __cs.settings_account_title(inputs)
	return __en.settings_account_title(inputs)
});
/**
* | output |
* | --- |
* | "Clients can approve through a review link" |
*
* @param {Settings_Allow_ReviewersInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_allow_reviewers = /** @type {((inputs?: Settings_Allow_ReviewersInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Allow_ReviewersInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_allow_reviewers(inputs)
	if (locale === "cs") return __cs.settings_allow_reviewers(inputs)
	return __en.settings_allow_reviewers(inputs)
});
/**
* | output |
* | --- |
* | "Someone outside the workspace can then approve or reject posts, also ones an agent wrote. It counts as the vote of the member who made the link. Works for ap..." |
*
* @param {Settings_Allow_Reviewers_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_allow_reviewers_hint = /** @type {((inputs?: Settings_Allow_Reviewers_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Allow_Reviewers_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_allow_reviewers_hint(inputs)
	if (locale === "cs") return __cs.settings_allow_reviewers_hint(inputs)
	return __en.settings_allow_reviewers_hint(inputs)
});
/**
* | output |
* | --- |
* | "Requesters can approve their own posts" |
*
* @param {Settings_Allow_SelfInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_allow_self = /** @type {((inputs?: Settings_Allow_SelfInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Allow_SelfInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_allow_self(inputs)
	if (locale === "cs") return __cs.settings_allow_self(inputs)
	return __en.settings_allow_self(inputs)
});
/**
* | output |
* | --- |
* | "API keys" |
*
* @param {Settings_Api_Keys_NavInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_api_keys_nav = /** @type {((inputs?: Settings_Api_Keys_NavInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Api_Keys_NavInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_api_keys_nav(inputs)
	if (locale === "cs") return __cs.settings_api_keys_nav(inputs)
	return __en.settings_api_keys_nav(inputs)
});
/**
* | output |
* | --- |
* | "Posts need approval" |
*
* @param {Settings_Approval_RequiredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_approval_required = /** @type {((inputs?: Settings_Approval_RequiredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Approval_RequiredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_approval_required(inputs)
	if (locale === "cs") return __cs.settings_approval_required(inputs)
	return __en.settings_approval_required(inputs)
});
/**
* | output |
* | --- |
* | "Decide whether posts need an approval before they go out." |
*
* @param {Settings_Approvals_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_approvals_intro = /** @type {((inputs?: Settings_Approvals_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Approvals_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_approvals_intro(inputs)
	if (locale === "cs") return __cs.settings_approvals_intro(inputs)
	return __en.settings_approvals_intro(inputs)
});
/**
* | output |
* | --- |
* | "Approvals" |
*
* @param {Settings_Approvals_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_approvals_title = /** @type {((inputs?: Settings_Approvals_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Approvals_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_approvals_title(inputs)
	if (locale === "cs") return __cs.settings_approvals_title(inputs)
	return __en.settings_approvals_title(inputs)
});
/**
* | output |
* | --- |
* | "What the assistant sends has changed since {when}, so it is off. Read the list below and turn it on again if you agree." |
*
* @param {Settings_Assistant_ChangedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_changed = /** @type {((inputs: Settings_Assistant_ChangedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_ChangedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_changed(inputs)
	if (locale === "cs") return __cs.settings_assistant_changed(inputs)
	return __en.settings_assistant_changed(inputs)
});
/**
* | output |
* | --- |
* | "The assistant suggests posts from a short brief and rewrites a text for another network. It never saves, schedules or approves anything." |
*
* @param {Settings_Assistant_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_intro = /** @type {((inputs?: Settings_Assistant_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_intro(inputs)
	if (locale === "cs") return __cs.settings_assistant_intro(inputs)
	return __en.settings_assistant_intro(inputs)
});
/**
* | output |
* | --- |
* | "The brand" |
*
* @param {Settings_Assistant_Kind_BrandInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_kind_brand = /** @type {((inputs?: Settings_Assistant_Kind_BrandInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Kind_BrandInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_kind_brand(inputs)
	if (locale === "cs") return __cs.settings_assistant_kind_brand(inputs)
	return __en.settings_assistant_kind_brand(inputs)
});
/**
* | output |
* | --- |
* | "Its name, language, website and approved domains." |
*
* @param {Settings_Assistant_Kind_Brand_WhatInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_kind_brand_what = /** @type {((inputs?: Settings_Assistant_Kind_Brand_WhatInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Kind_Brand_WhatInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_kind_brand_what(inputs)
	if (locale === "cs") return __cs.settings_assistant_kind_brand_what(inputs)
	return __en.settings_assistant_kind_brand_what(inputs)
});
/**
* | output |
* | --- |
* | "The brief" |
*
* @param {Settings_Assistant_Kind_BriefInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_kind_brief = /** @type {((inputs?: Settings_Assistant_Kind_BriefInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Kind_BriefInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_kind_brief(inputs)
	if (locale === "cs") return __cs.settings_assistant_kind_brief(inputs)
	return __en.settings_assistant_kind_brief(inputs)
});
/**
* | output |
* | --- |
* | "As typed, up to 4,000 characters." |
*
* @param {Settings_Assistant_Kind_Brief_WhatInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_kind_brief_what = /** @type {((inputs?: Settings_Assistant_Kind_Brief_WhatInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Kind_Brief_WhatInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_kind_brief_what(inputs)
	if (locale === "cs") return __cs.settings_assistant_kind_brief_what(inputs)
	return __en.settings_assistant_kind_brief_what(inputs)
});
/**
* | output |
* | --- |
* | "The chosen channels" |
*
* @param {Settings_Assistant_Kind_ChannelsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_kind_channels = /** @type {((inputs?: Settings_Assistant_Kind_ChannelsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Kind_ChannelsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_kind_channels(inputs)
	if (locale === "cs") return __cs.settings_assistant_kind_channels(inputs)
	return __en.settings_assistant_kind_channels(inputs)
});
/**
* | output |
* | --- |
* | "Their names, networks, text limits and signatures." |
*
* @param {Settings_Assistant_Kind_Channels_WhatInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_kind_channels_what = /** @type {((inputs?: Settings_Assistant_Kind_Channels_WhatInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Kind_Channels_WhatInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_kind_channels_what(inputs)
	if (locale === "cs") return __cs.settings_assistant_kind_channels_what(inputs)
	return __en.settings_assistant_kind_channels_what(inputs)
});
/**
* | output |
* | --- |
* | "The chosen images" |
*
* @param {Settings_Assistant_Kind_ImagesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_kind_images = /** @type {((inputs?: Settings_Assistant_Kind_ImagesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Kind_ImagesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_kind_images(inputs)
	if (locale === "cs") return __cs.settings_assistant_kind_images(inputs)
	return __en.settings_assistant_kind_images(inputs)
});
/**
* | output |
* | --- |
* | "Up to 4, made smaller and without metadata. Only the first frame of an animated image." |
*
* @param {Settings_Assistant_Kind_Images_WhatInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_kind_images_what = /** @type {((inputs?: Settings_Assistant_Kind_Images_WhatInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Kind_Images_WhatInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_kind_images_what(inputs)
	if (locale === "cs") return __cs.settings_assistant_kind_images_what(inputs)
	return __en.settings_assistant_kind_images_what(inputs)
});
/**
* | output |
* | --- |
* | "Recent posts" |
*
* @param {Settings_Assistant_Kind_PostsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_kind_posts = /** @type {((inputs?: Settings_Assistant_Kind_PostsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Kind_PostsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_kind_posts(inputs)
	if (locale === "cs") return __cs.settings_assistant_kind_posts(inputs)
	return __en.settings_assistant_kind_posts(inputs)
});
/**
* | output |
* | --- |
* | "The text of up to 10 posts published in the last 90 days, each cut at 1,500 characters. Only posts the person asking may open." |
*
* @param {Settings_Assistant_Kind_Posts_WhatInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_kind_posts_what = /** @type {((inputs?: Settings_Assistant_Kind_Posts_WhatInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Kind_Posts_WhatInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_kind_posts_what(inputs)
	if (locale === "cs") return __cs.settings_assistant_kind_posts_what(inputs)
	return __en.settings_assistant_kind_posts_what(inputs)
});
/**
* | output |
* | --- |
* | "The text to rewrite" |
*
* @param {Settings_Assistant_Kind_RewriteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_kind_rewrite = /** @type {((inputs?: Settings_Assistant_Kind_RewriteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Kind_RewriteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_kind_rewrite(inputs)
	if (locale === "cs") return __cs.settings_assistant_kind_rewrite(inputs)
	return __en.settings_assistant_kind_rewrite(inputs)
});
/**
* | output |
* | --- |
* | "As it stands in the post, also when the post is an unpublished draft. Up to 10,000 characters." |
*
* @param {Settings_Assistant_Kind_Rewrite_WhatInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_kind_rewrite_what = /** @type {((inputs?: Settings_Assistant_Kind_Rewrite_WhatInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Kind_Rewrite_WhatInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_kind_rewrite_what(inputs)
	if (locale === "cs") return __cs.settings_assistant_kind_rewrite_what(inputs)
	return __en.settings_assistant_kind_rewrite_what(inputs)
});
/**
* | output |
* | --- |
* | "Free times" |
*
* @param {Settings_Assistant_Kind_TimesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_kind_times = /** @type {((inputs?: Settings_Assistant_Kind_TimesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Kind_TimesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_kind_times(inputs)
	if (locale === "cs") return __cs.settings_assistant_kind_times(inputs)
	return __en.settings_assistant_kind_times(inputs)
});
/**
* | output |
* | --- |
* | "Up to 30 free queue times of the chosen channels." |
*
* @param {Settings_Assistant_Kind_Times_WhatInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_kind_times_what = /** @type {((inputs?: Settings_Assistant_Kind_Times_WhatInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Kind_Times_WhatInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_kind_times_what(inputs)
	if (locale === "cs") return __cs.settings_assistant_kind_times_what(inputs)
	return __en.settings_assistant_kind_times_what(inputs)
});
/**
* | output |
* | --- |
* | "Every post made with the assistant needs an approval, even after someone rewrites it." |
*
* @param {Settings_Assistant_Know_ApprovalInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_know_approval = /** @type {((inputs?: Settings_Assistant_Know_ApprovalInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Know_ApprovalInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_know_approval(inputs)
	if (locale === "cs") return __cs.settings_assistant_know_approval(inputs)
	return __en.settings_assistant_know_approval(inputs)
});
/**
* | output |
* | --- |
* | "The operator of this server pays for every use." |
*
* @param {Settings_Assistant_Know_CostInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_know_cost = /** @type {((inputs?: Settings_Assistant_Know_CostInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Know_CostInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_know_cost(inputs)
	if (locale === "cs") return __cs.settings_assistant_know_cost(inputs)
	return __en.settings_assistant_know_cost(inputs)
});
/**
* | output |
* | --- |
* | "Names and faces aren't removed. If a brief, a draft or an image shows a person's name or face, the AI company gets it." |
*
* @param {Settings_Assistant_Know_NamesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_know_names = /** @type {((inputs?: Settings_Assistant_Know_NamesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Know_NamesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_know_names(inputs)
	if (locale === "cs") return __cs.settings_assistant_know_names(inputs)
	return __en.settings_assistant_know_names(inputs)
});
/**
* | output |
* | --- |
* | "The AI company may keep what it gets for a while." |
*
* @param {Settings_Assistant_Know_RetentionInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_know_retention = /** @type {((inputs?: Settings_Assistant_Know_RetentionInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Know_RetentionInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_know_retention(inputs)
	if (locale === "cs") return __cs.settings_assistant_know_retention(inputs)
	return __en.settings_assistant_know_retention(inputs)
});
/**
* | output |
* | --- |
* | "How long it keeps data" |
*
* @param {Settings_Assistant_Know_Retention_LinkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_know_retention_link = /** @type {((inputs?: Settings_Assistant_Know_Retention_LinkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Know_Retention_LinkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_know_retention_link(inputs)
	if (locale === "cs") return __cs.settings_assistant_know_retention_link(inputs)
	return __en.settings_assistant_know_retention_link(inputs)
});
/**
* | output |
* | --- |
* | "Before you turn it on" |
*
* @param {Settings_Assistant_Know_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_know_title = /** @type {((inputs?: Settings_Assistant_Know_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Know_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_know_title(inputs)
	if (locale === "cs") return __cs.settings_assistant_know_title(inputs)
	return __en.settings_assistant_know_title(inputs)
});
/**
* | output |
* | --- |
* | "The assistant isn't set up on this server. Its operator has to add a key of the AI company and choose a model first." |
*
* @param {Settings_Assistant_Not_ConfiguredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_not_configured = /** @type {((inputs?: Settings_Assistant_Not_ConfiguredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Not_ConfiguredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_not_configured(inputs)
	if (locale === "cs") return __cs.settings_assistant_not_configured(inputs)
	return __en.settings_assistant_not_configured(inputs)
});
/**
* | output |
* | --- |
* | "The assistant is off in this workspace." |
*
* @param {Settings_Assistant_OffInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_off = /** @type {((inputs?: Settings_Assistant_OffInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_OffInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_off(inputs)
	if (locale === "cs") return __cs.settings_assistant_off(inputs)
	return __en.settings_assistant_off(inputs)
});
/**
* | output |
* | --- |
* | "The assistant has been on since {when}." |
*
* @param {Settings_Assistant_On_SinceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_on_since = /** @type {((inputs: Settings_Assistant_On_SinceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_On_SinceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_on_since(inputs)
	if (locale === "cs") return __cs.settings_assistant_on_since(inputs)
	return __en.settings_assistant_on_since(inputs)
});
/**
* | output |
* | --- |
* | "This page is out of date and can't show everything the assistant sends now. Reload it before you turn the assistant on." |
*
* @param {Settings_Assistant_OutdatedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_outdated = /** @type {((inputs?: Settings_Assistant_OutdatedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_OutdatedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_outdated(inputs)
	if (locale === "cs") return __cs.settings_assistant_outdated(inputs)
	return __en.settings_assistant_outdated(inputs)
});
/**
* | output |
* | --- |
* | "Reload the page" |
*
* @param {Settings_Assistant_ReloadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_reload = /** @type {((inputs?: Settings_Assistant_ReloadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_ReloadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_reload(inputs)
	if (locale === "cs") return __cs.settings_assistant_reload(inputs)
	return __en.settings_assistant_reload(inputs)
});
/**
* | output |
* | --- |
* | "When someone uses the assistant, the AI company gets only what this list names. Rewriting a text sends just the text, the brand and the one channel." |
*
* @param {Settings_Assistant_Sent_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_sent_intro = /** @type {((inputs?: Settings_Assistant_Sent_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Sent_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_sent_intro(inputs)
	if (locale === "cs") return __cs.settings_assistant_sent_intro(inputs)
	return __en.settings_assistant_sent_intro(inputs)
});
/**
* | output |
* | --- |
* | "What is sent" |
*
* @param {Settings_Assistant_Sent_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_sent_title = /** @type {((inputs?: Settings_Assistant_Sent_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Sent_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_sent_title(inputs)
	if (locale === "cs") return __cs.settings_assistant_sent_title(inputs)
	return __en.settings_assistant_sent_title(inputs)
});
/**
* | output |
* | --- |
* | "AI company" |
*
* @param {Settings_Assistant_Sent_ToInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_sent_to = /** @type {((inputs?: Settings_Assistant_Sent_ToInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Sent_ToInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_sent_to(inputs)
	if (locale === "cs") return __cs.settings_assistant_sent_to(inputs)
	return __en.settings_assistant_sent_to(inputs)
});
/**
* | output |
* | --- |
* | "Assistant" |
*
* @param {Settings_Assistant_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_title = /** @type {((inputs?: Settings_Assistant_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_title(inputs)
	if (locale === "cs") return __cs.settings_assistant_title(inputs)
	return __en.settings_assistant_title(inputs)
});
/**
* | output |
* | --- |
* | "Turn off the assistant" |
*
* @param {Settings_Assistant_Turn_OffInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_turn_off = /** @type {((inputs?: Settings_Assistant_Turn_OffInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Turn_OffInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_turn_off(inputs)
	if (locale === "cs") return __cs.settings_assistant_turn_off(inputs)
	return __en.settings_assistant_turn_off(inputs)
});
/**
* | output |
* | --- |
* | "Turn on the assistant" |
*
* @param {Settings_Assistant_Turn_OnInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_turn_on = /** @type {((inputs?: Settings_Assistant_Turn_OnInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Turn_OnInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_turn_on(inputs)
	if (locale === "cs") return __cs.settings_assistant_turn_on(inputs)
	return __en.settings_assistant_turn_on(inputs)
});
/**
* | output |
* | --- |
* | "The assistant is off" |
*
* @param {Settings_Assistant_Turned_OffInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_turned_off = /** @type {((inputs?: Settings_Assistant_Turned_OffInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Turned_OffInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_turned_off(inputs)
	if (locale === "cs") return __cs.settings_assistant_turned_off(inputs)
	return __en.settings_assistant_turned_off(inputs)
});
/**
* | output |
* | --- |
* | "The assistant is on" |
*
* @param {Settings_Assistant_Turned_OnInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_assistant_turned_on = /** @type {((inputs?: Settings_Assistant_Turned_OnInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Assistant_Turned_OnInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_assistant_turned_on(inputs)
	if (locale === "cs") return __cs.settings_assistant_turned_on(inputs)
	return __en.settings_assistant_turned_on(inputs)
});
/**
* | output |
* | --- |
* | "Add brand" |
*
* @param {Settings_Brand_AddInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_add = /** @type {((inputs?: Settings_Brand_AddInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_AddInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_add(inputs)
	if (locale === "cs") return __cs.settings_brand_add(inputs)
	return __en.settings_brand_add(inputs)
});
/**
* | output |
* | --- |
* | "Archive" |
*
* @param {Settings_Brand_ArchiveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_archive = /** @type {((inputs?: Settings_Brand_ArchiveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_ArchiveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_archive(inputs)
	if (locale === "cs") return __cs.settings_brand_archive(inputs)
	return __en.settings_brand_archive(inputs)
});
/**
* | output |
* | --- |
* | "Archive brand {name}" |
*
* @param {Settings_Brand_Archive_OfInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_archive_of = /** @type {((inputs: Settings_Brand_Archive_OfInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_Archive_OfInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_archive_of(inputs)
	if (locale === "cs") return __cs.settings_brand_archive_of(inputs)
	return __en.settings_brand_archive_of(inputs)
});
/**
* | output |
* | --- |
* | "Archived" |
*
* @param {Settings_Brand_ArchivedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_archived = /** @type {((inputs?: Settings_Brand_ArchivedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_ArchivedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_archived(inputs)
	if (locale === "cs") return __cs.settings_brand_archived(inputs)
	return __en.settings_brand_archived(inputs)
});
/**
* | output |
* | --- |
* | "Brand archived" |
*
* @param {Settings_Brand_Archived_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_archived_done = /** @type {((inputs?: Settings_Brand_Archived_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_Archived_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_archived_done(inputs)
	if (locale === "cs") return __cs.settings_brand_archived_done(inputs)
	return __en.settings_brand_archived_done(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} channel" |
* | * | "{count} channels" |
*
* @param {Settings_Brand_ChannelsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_channels = /** @type {((inputs: Settings_Brand_ChannelsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_ChannelsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_channels(inputs)
	if (locale === "cs") return __cs.settings_brand_channels(inputs)
	return __en.settings_brand_channels(inputs)
});
/**
* | output |
* | --- |
* | "Brand {name} added" |
*
* @param {Settings_Brand_CreatedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_created = /** @type {((inputs: Settings_Brand_CreatedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_CreatedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_created(inputs)
	if (locale === "cs") return __cs.settings_brand_created(inputs)
	return __en.settings_brand_created(inputs)
});
/**
* | output |
* | --- |
* | "This brand still has channels. Move its channels first." |
*
* @param {Settings_Brand_In_UseInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_in_use = /** @type {((inputs?: Settings_Brand_In_UseInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_In_UseInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_in_use(inputs)
	if (locale === "cs") return __cs.settings_brand_in_use(inputs)
	return __en.settings_brand_in_use(inputs)
});
/**
* | output |
* | --- |
* | "Group channels by client or brand. Each brand can have its own approval rules." |
*
* @param {Settings_Brand_List_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_list_intro = /** @type {((inputs?: Settings_Brand_List_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_List_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_list_intro(inputs)
	if (locale === "cs") return __cs.settings_brand_list_intro(inputs)
	return __en.settings_brand_list_intro(inputs)
});
/**
* | output |
* | --- |
* | "Brands" |
*
* @param {Settings_Brand_List_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_list_title = /** @type {((inputs?: Settings_Brand_List_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_List_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_list_title(inputs)
	if (locale === "cs") return __cs.settings_brand_list_title(inputs)
	return __en.settings_brand_list_title(inputs)
});
/**
* | output |
* | --- |
* | "Name of brand {name}" |
*
* @param {Settings_Brand_NameInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_name = /** @type {((inputs: Settings_Brand_NameInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_NameInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_name(inputs)
	if (locale === "cs") return __cs.settings_brand_name(inputs)
	return __en.settings_brand_name(inputs)
});
/**
* | output |
* | --- |
* | "Enter a name of 1 to 120 characters." |
*
* @param {Settings_Brand_Name_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_name_invalid = /** @type {((inputs?: Settings_Brand_Name_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_Name_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_name_invalid(inputs)
	if (locale === "cs") return __cs.settings_brand_name_invalid(inputs)
	return __en.settings_brand_name_invalid(inputs)
});
/**
* | output |
* | --- |
* | "A brand with this name already exists." |
*
* @param {Settings_Brand_Name_TakenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_name_taken = /** @type {((inputs?: Settings_Brand_Name_TakenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_Name_TakenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_name_taken(inputs)
	if (locale === "cs") return __cs.settings_brand_name_taken(inputs)
	return __en.settings_brand_name_taken(inputs)
});
/**
* | output |
* | --- |
* | "New brand name" |
*
* @param {Settings_Brand_NewInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_new = /** @type {((inputs?: Settings_Brand_NewInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_NewInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_new(inputs)
	if (locale === "cs") return __cs.settings_brand_new(inputs)
	return __en.settings_brand_new(inputs)
});
/**
* | output |
* | --- |
* | "Override workspace policy" |
*
* @param {Settings_Brand_OverrideInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_override = /** @type {((inputs?: Settings_Brand_OverrideInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_OverrideInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_override(inputs)
	if (locale === "cs") return __cs.settings_brand_override(inputs)
	return __en.settings_brand_override(inputs)
});
/**
* | output |
* | --- |
* | "Override workspace policy for {name}" |
*
* @param {Settings_Brand_Override_OfInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_override_of = /** @type {((inputs: Settings_Brand_Override_OfInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_Override_OfInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_override_of(inputs)
	if (locale === "cs") return __cs.settings_brand_override_of(inputs)
	return __en.settings_brand_override_of(inputs)
});
/**
* | output |
* | --- |
* | "The brand follows the workspace rules again." |
*
* @param {Settings_Brand_Override_RemovedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_override_removed = /** @type {((inputs?: Settings_Brand_Override_RemovedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_Override_RemovedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_override_removed(inputs)
	if (locale === "cs") return __cs.settings_brand_override_removed(inputs)
	return __en.settings_brand_override_removed(inputs)
});
/**
* | output |
* | --- |
* | "Approval rules for {name}" |
*
* @param {Settings_Brand_Policy_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_policy_title = /** @type {((inputs: Settings_Brand_Policy_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_Policy_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_policy_title(inputs)
	if (locale === "cs") return __cs.settings_brand_policy_title(inputs)
	return __en.settings_brand_policy_title(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "Approval required: {count} approval" |
* | * | "Approval required: {count} approvals" |
*
* @param {Settings_Brand_RequiredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_required = /** @type {((inputs: Settings_Brand_RequiredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_RequiredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_required(inputs)
	if (locale === "cs") return __cs.settings_brand_required(inputs)
	return __en.settings_brand_required(inputs)
});
/**
* | output |
* | --- |
* | "Brand saved" |
*
* @param {Settings_Brand_SavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_saved = /** @type {((inputs?: Settings_Brand_SavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_SavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_saved(inputs)
	if (locale === "cs") return __cs.settings_brand_saved(inputs)
	return __en.settings_brand_saved(inputs)
});
/**
* | output |
* | --- |
* | "A post that goes to channels of several brands follows the strictest rules among its channels." |
*
* @param {Settings_Brand_StrictestInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_strictest = /** @type {((inputs?: Settings_Brand_StrictestInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_StrictestInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_strictest(inputs)
	if (locale === "cs") return __cs.settings_brand_strictest(inputs)
	return __en.settings_brand_strictest(inputs)
});
/**
* | output |
* | --- |
* | "Restore" |
*
* @param {Settings_Brand_UnarchiveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_unarchive = /** @type {((inputs?: Settings_Brand_UnarchiveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_UnarchiveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_unarchive(inputs)
	if (locale === "cs") return __cs.settings_brand_unarchive(inputs)
	return __en.settings_brand_unarchive(inputs)
});
/**
* | output |
* | --- |
* | "Restore brand {name}" |
*
* @param {Settings_Brand_Unarchive_OfInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_unarchive_of = /** @type {((inputs: Settings_Brand_Unarchive_OfInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_Unarchive_OfInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_unarchive_of(inputs)
	if (locale === "cs") return __cs.settings_brand_unarchive_of(inputs)
	return __en.settings_brand_unarchive_of(inputs)
});
/**
* | output |
* | --- |
* | "Brand restored" |
*
* @param {Settings_Brand_Unarchived_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_unarchived_done = /** @type {((inputs?: Settings_Brand_Unarchived_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_Unarchived_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_unarchived_done(inputs)
	if (locale === "cs") return __cs.settings_brand_unarchived_done(inputs)
	return __en.settings_brand_unarchived_done(inputs)
});
/**
* | output |
* | --- |
* | "Follows the workspace rules" |
*
* @param {Settings_Brand_Uses_WorkspaceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brand_uses_workspace = /** @type {((inputs?: Settings_Brand_Uses_WorkspaceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brand_Uses_WorkspaceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brand_uses_workspace(inputs)
	if (locale === "cs") return __cs.settings_brand_uses_workspace(inputs)
	return __en.settings_brand_uses_workspace(inputs)
});
/**
* | output |
* | --- |
* | "No brands yet." |
*
* @param {Settings_Brands_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brands_empty = /** @type {((inputs?: Settings_Brands_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brands_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brands_empty(inputs)
	if (locale === "cs") return __cs.settings_brands_empty(inputs)
	return __en.settings_brands_empty(inputs)
});
/**
* | output |
* | --- |
* | "Brand overrides" |
*
* @param {Settings_Brands_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_brands_title = /** @type {((inputs?: Settings_Brands_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Brands_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_brands_title(inputs)
	if (locale === "cs") return __cs.settings_brands_title(inputs)
	return __en.settings_brands_title(inputs)
});
/**
* | output |
* | --- |
* | "Someone else changed these settings. The latest version is shown." |
*
* @param {Settings_ConflictInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_conflict = /** @type {((inputs?: Settings_ConflictInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_ConflictInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_conflict(inputs)
	if (locale === "cs") return __cs.settings_conflict(inputs)
	return __en.settings_conflict(inputs)
});
/**
* | output |
* | --- |
* | "Nothing saved yet: these are the defaults." |
*
* @param {Settings_DefaultsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_defaults = /** @type {((inputs?: Settings_DefaultsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_DefaultsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_defaults(inputs)
	if (locale === "cs") return __cs.settings_defaults(inputs)
	return __en.settings_defaults(inputs)
});
/**
* | output |
* | --- |
* | "Name" |
*
* @param {Settings_Display_NameInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_display_name = /** @type {((inputs?: Settings_Display_NameInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Display_NameInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_display_name(inputs)
	if (locale === "cs") return __cs.settings_display_name(inputs)
	return __en.settings_display_name(inputs)
});
/**
* | output |
* | --- |
* | "Approvals" |
*
* @param {Settings_Email_ApprovalsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_email_approvals = /** @type {((inputs?: Settings_Email_ApprovalsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Email_ApprovalsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_email_approvals(inputs)
	if (locale === "cs") return __cs.settings_email_approvals(inputs)
	return __en.settings_email_approvals(inputs)
});
/**
* | output |
* | --- |
* | "Approval requests and decisions" |
*
* @param {Settings_Email_Approvals_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_email_approvals_hint = /** @type {((inputs?: Settings_Email_Approvals_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Email_Approvals_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_email_approvals_hint(inputs)
	if (locale === "cs") return __cs.settings_email_approvals_hint(inputs)
	return __en.settings_email_approvals_hint(inputs)
});
/**
* | output |
* | --- |
* | "Channel problems" |
*
* @param {Settings_Email_ChannelsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_email_channels = /** @type {((inputs?: Settings_Email_ChannelsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Email_ChannelsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_email_channels(inputs)
	if (locale === "cs") return __cs.settings_email_channels(inputs)
	return __en.settings_email_channels(inputs)
});
/**
* | output |
* | --- |
* | "Channels that need reconnecting or are about to expire" |
*
* @param {Settings_Email_Channels_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_email_channels_hint = /** @type {((inputs?: Settings_Email_Channels_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Email_Channels_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_email_channels_hint(inputs)
	if (locale === "cs") return __cs.settings_email_channels_hint(inputs)
	return __en.settings_email_channels_hint(inputs)
});
/**
* | output |
* | --- |
* | "Your notification settings weren't saved. Try again." |
*
* @param {Settings_Email_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_email_failed = /** @type {((inputs?: Settings_Email_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Email_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_email_failed(inputs)
	if (locale === "cs") return __cs.settings_email_failed(inputs)
	return __en.settings_email_failed(inputs)
});
/**
* | output |
* | --- |
* | "Failures" |
*
* @param {Settings_Email_FailuresInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_email_failures = /** @type {((inputs?: Settings_Email_FailuresInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Email_FailuresInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_email_failures(inputs)
	if (locale === "cs") return __cs.settings_email_failures(inputs)
	return __en.settings_email_failures(inputs)
});
/**
* | output |
* | --- |
* | "Posts that fail, stop partway or need you to post manually" |
*
* @param {Settings_Email_Failures_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_email_failures_hint = /** @type {((inputs?: Settings_Email_Failures_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Email_Failures_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_email_failures_hint(inputs)
	if (locale === "cs") return __cs.settings_email_failures_hint(inputs)
	return __en.settings_email_failures_hint(inputs)
});
/**
* | output |
* | --- |
* | "Email notifications" |
*
* @param {Settings_Email_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_email_title = /** @type {((inputs?: Settings_Email_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Email_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_email_title(inputs)
	if (locale === "cs") return __cs.settings_email_title(inputs)
	return __en.settings_email_title(inputs)
});
/**
* | output |
* | --- |
* | "Active" |
*
* @param {Settings_Feed_ActiveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_active = /** @type {((inputs?: Settings_Feed_ActiveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_ActiveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_active(inputs)
	if (locale === "cs") return __cs.settings_feed_active(inputs)
	return __en.settings_feed_active(inputs)
});
/**
* | output |
* | --- |
* | "Add feed" |
*
* @param {Settings_Feed_AddInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_add = /** @type {((inputs?: Settings_Feed_AddInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_AddInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_add(inputs)
	if (locale === "cs") return __cs.settings_feed_add(inputs)
	return __en.settings_feed_add(inputs)
});
/**
* | output |
* | --- |
* | "Cancel" |
*
* @param {Settings_Feed_CancelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_cancel = /** @type {((inputs?: Settings_Feed_CancelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_CancelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_cancel(inputs)
	if (locale === "cs") return __cs.settings_feed_cancel(inputs)
	return __en.settings_feed_cancel(inputs)
});
/**
* | output |
* | --- |
* | "One of the channels no longer exists." |
*
* @param {Settings_Feed_Channel_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_channel_gone = /** @type {((inputs?: Settings_Feed_Channel_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Channel_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_channel_gone(inputs)
	if (locale === "cs") return __cs.settings_feed_channel_gone(inputs)
	return __en.settings_feed_channel_gone(inputs)
});
/**
* | output |
* | --- |
* | "{channel} needs each post chosen by a person. Use draft mode for this feed or remove the channel." |
*
* @param {Settings_Feed_Channel_Manual_OnlyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_channel_manual_only = /** @type {((inputs: Settings_Feed_Channel_Manual_OnlyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Channel_Manual_OnlyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_channel_manual_only(inputs)
	if (locale === "cs") return __cs.settings_feed_channel_manual_only(inputs)
	return __en.settings_feed_channel_manual_only(inputs)
});
/**
* | output |
* | --- |
* | "{channel} has no queue times. Add some on the Channels page, or save new items as drafts." |
*
* @param {Settings_Feed_Channel_QueueInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_channel_queue = /** @type {((inputs: Settings_Feed_Channel_QueueInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Channel_QueueInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_channel_queue(inputs)
	if (locale === "cs") return __cs.settings_feed_channel_queue(inputs)
	return __en.settings_feed_channel_queue(inputs)
});
/**
* | output |
* | --- |
* | "{channel} can post neither text alone nor text with one image." |
*
* @param {Settings_Feed_Channel_UnsupportedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_channel_unsupported = /** @type {((inputs: Settings_Feed_Channel_UnsupportedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Channel_UnsupportedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_channel_unsupported(inputs)
	if (locale === "cs") return __cs.settings_feed_channel_unsupported(inputs)
	return __en.settings_feed_channel_unsupported(inputs)
});
/**
* | output |
* | --- |
* | "Channels" |
*
* @param {Settings_Feed_ChannelsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_channels = /** @type {((inputs?: Settings_Feed_ChannelsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_ChannelsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_channels(inputs)
	if (locale === "cs") return __cs.settings_feed_channels(inputs)
	return __en.settings_feed_channels(inputs)
});
/**
* | output |
* | --- |
* | "Only channels that can post text alone or text with one image are listed." |
*
* @param {Settings_Feed_Channels_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_channels_hint = /** @type {((inputs?: Settings_Feed_Channels_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Channels_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_channels_hint(inputs)
	if (locale === "cs") return __cs.settings_feed_channels_hint(inputs)
	return __en.settings_feed_channels_hint(inputs)
});
/**
* | output |
* | --- |
* | "Channels that need an image, such as Instagram, get only the items that have one." |
*
* @param {Settings_Feed_Channels_Image_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_channels_image_hint = /** @type {((inputs?: Settings_Feed_Channels_Image_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Channels_Image_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_channels_image_hint(inputs)
	if (locale === "cs") return __cs.settings_feed_channels_image_hint(inputs)
	return __en.settings_feed_channels_image_hint(inputs)
});
/**
* | output |
* | --- |
* | "Checking feed…" |
*
* @param {Settings_Feed_CheckingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_checking = /** @type {((inputs?: Settings_Feed_CheckingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_CheckingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_checking(inputs)
	if (locale === "cs") return __cs.settings_feed_checking(inputs)
	return __en.settings_feed_checking(inputs)
});
/**
* | output |
* | --- |
* | "Delete feed {name}" |
*
* @param {Settings_Feed_DeleteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_delete = /** @type {((inputs: Settings_Feed_DeleteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_DeleteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_delete(inputs)
	if (locale === "cs") return __cs.settings_feed_delete(inputs)
	return __en.settings_feed_delete(inputs)
});
/**
* | output |
* | --- |
* | "Posts it has already made stay as they are." |
*
* @param {Settings_Feed_Delete_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_delete_body = /** @type {((inputs?: Settings_Feed_Delete_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Delete_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_delete_body(inputs)
	if (locale === "cs") return __cs.settings_feed_delete_body(inputs)
	return __en.settings_feed_delete_body(inputs)
});
/**
* | output |
* | --- |
* | "Delete feed" |
*
* @param {Settings_Feed_Delete_ConfirmInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_delete_confirm = /** @type {((inputs?: Settings_Feed_Delete_ConfirmInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Delete_ConfirmInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_delete_confirm(inputs)
	if (locale === "cs") return __cs.settings_feed_delete_confirm(inputs)
	return __en.settings_feed_delete_confirm(inputs)
});
/**
* | output |
* | --- |
* | "Delete feed “{name}”?" |
*
* @param {Settings_Feed_Delete_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_delete_title = /** @type {((inputs: Settings_Feed_Delete_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Delete_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_delete_title(inputs)
	if (locale === "cs") return __cs.settings_feed_delete_title(inputs)
	return __en.settings_feed_delete_title(inputs)
});
/**
* | output |
* | --- |
* | "Feed deleted" |
*
* @param {Settings_Feed_DeletedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_deleted = /** @type {((inputs?: Settings_Feed_DeletedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_DeletedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_deleted(inputs)
	if (locale === "cs") return __cs.settings_feed_deleted(inputs)
	return __en.settings_feed_deleted(inputs)
});
/**
* | output |
* | --- |
* | "{channels} would each post every item with the same text. {network} forbids identical posts across several accounts, so consider keeping only one of them in ..." |
*
* @param {Settings_Feed_Duplicate_TextInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_duplicate_text = /** @type {((inputs: Settings_Feed_Duplicate_TextInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Duplicate_TextInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_duplicate_text(inputs)
	if (locale === "cs") return __cs.settings_feed_duplicate_text(inputs)
	return __en.settings_feed_duplicate_text(inputs)
});
/**
* | output |
* | --- |
* | "Edit" |
*
* @param {Settings_Feed_EditInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_edit = /** @type {((inputs?: Settings_Feed_EditInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_EditInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_edit(inputs)
	if (locale === "cs") return __cs.settings_feed_edit(inputs)
	return __en.settings_feed_edit(inputs)
});
/**
* | output |
* | --- |
* | "Edit feed {name}" |
*
* @param {Settings_Feed_Edit_NamedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_edit_named = /** @type {((inputs: Settings_Feed_Edit_NamedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Edit_NamedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_edit_named(inputs)
	if (locale === "cs") return __cs.settings_feed_edit_named(inputs)
	return __en.settings_feed_edit_named(inputs)
});
/**
* | output |
* | --- |
* | "Edit feed" |
*
* @param {Settings_Feed_Edit_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_edit_title = /** @type {((inputs?: Settings_Feed_Edit_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Edit_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_edit_title(inputs)
	if (locale === "cs") return __cs.settings_feed_edit_title(inputs)
	return __en.settings_feed_edit_title(inputs)
});
/**
* | output |
* | --- |
* | "This link isn't an RSS or Atom feed." |
*
* @param {Settings_Feed_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_invalid = /** @type {((inputs?: Settings_Feed_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_invalid(inputs)
	if (locale === "cs") return __cs.settings_feed_invalid(inputs)
	return __en.settings_feed_invalid(inputs)
});
/**
* | output |
* | --- |
* | "Keep feed" |
*
* @param {Settings_Feed_KeepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_keep = /** @type {((inputs?: Settings_Feed_KeepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_KeepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_keep(inputs)
	if (locale === "cs") return __cs.settings_feed_keep(inputs)
	return __en.settings_feed_keep(inputs)
});
/**
* | output |
* | --- |
* | "Last checked {time}" |
*
* @param {Settings_Feed_Last_CheckInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_last_check = /** @type {((inputs: Settings_Feed_Last_CheckInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Last_CheckInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_last_check(inputs)
	if (locale === "cs") return __cs.settings_feed_last_check(inputs)
	return __en.settings_feed_last_check(inputs)
});
/**
* | kind | output |
* | --- | --- |
* | "url_blocked" | "Last check failed: this address isn't allowed." |
* | "fetch_failed" | "Last check failed: the feed couldn't be fetched." |
* | "timed_out" | "Last check failed: the feed took too long to answer." |
* | "too_large" | "Last check failed: the feed is too large." |
* | "feed_invalid" | "Last check failed: the link isn't an RSS or Atom feed." |
* | * | "Last check failed." |
*
* @param {Settings_Feed_Last_ErrorInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_last_error = /** @type {((inputs: Settings_Feed_Last_ErrorInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Last_ErrorInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_last_error(inputs)
	if (locale === "cs") return __cs.settings_feed_last_error(inputs)
	return __en.settings_feed_last_error(inputs)
});
/**
* | output |
* | --- |
* | "This workspace has reached its limit of feeds. Delete one first." |
*
* @param {Settings_Feed_LimitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_limit = /** @type {((inputs?: Settings_Feed_LimitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_LimitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_limit(inputs)
	if (locale === "cs") return __cs.settings_feed_limit(inputs)
	return __en.settings_feed_limit(inputs)
});
/**
* | output |
* | --- |
* | "New items" |
*
* @param {Settings_Feed_ModeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_mode = /** @type {((inputs?: Settings_Feed_ModeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_ModeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_mode(inputs)
	if (locale === "cs") return __cs.settings_feed_mode(inputs)
	return __en.settings_feed_mode(inputs)
});
/**
* | output |
* | --- |
* | "Save as draft" |
*
* @param {Settings_Feed_Mode_DraftInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_mode_draft = /** @type {((inputs?: Settings_Feed_Mode_DraftInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Mode_DraftInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_mode_draft(inputs)
	if (locale === "cs") return __cs.settings_feed_mode_draft(inputs)
	return __en.settings_feed_mode_draft(inputs)
});
/**
* | output |
* | --- |
* | "Add to queue" |
*
* @param {Settings_Feed_Mode_QueueInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_mode_queue = /** @type {((inputs?: Settings_Feed_Mode_QueueInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Mode_QueueInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_mode_queue(inputs)
	if (locale === "cs") return __cs.settings_feed_mode_queue(inputs)
	return __en.settings_feed_mode_queue(inputs)
});
/**
* | output |
* | --- |
* | "Name" |
*
* @param {Settings_Feed_NameInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_name = /** @type {((inputs?: Settings_Feed_NameInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_NameInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_name(inputs)
	if (locale === "cs") return __cs.settings_feed_name(inputs)
	return __en.settings_feed_name(inputs)
});
/**
* | output |
* | --- |
* | "The name is empty or too long." |
*
* @param {Settings_Feed_Name_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_name_invalid = /** @type {((inputs?: Settings_Feed_Name_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Name_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_name_invalid(inputs)
	if (locale === "cs") return __cs.settings_feed_name_invalid(inputs)
	return __en.settings_feed_name_invalid(inputs)
});
/**
* | output |
* | --- |
* | "Not checked yet" |
*
* @param {Settings_Feed_Never_CheckedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_never_checked = /** @type {((inputs?: Settings_Feed_Never_CheckedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Never_CheckedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_never_checked(inputs)
	if (locale === "cs") return __cs.settings_feed_never_checked(inputs)
	return __en.settings_feed_never_checked(inputs)
});
/**
* | output |
* | --- |
* | "No channel can post text alone or text with one image yet. Connect one first." |
*
* @param {Settings_Feed_No_ChannelsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_no_channels = /** @type {((inputs?: Settings_Feed_No_ChannelsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_No_ChannelsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_no_channels(inputs)
	if (locale === "cs") return __cs.settings_feed_no_channels(inputs)
	return __en.settings_feed_no_channels(inputs)
});
/**
* | output |
* | --- |
* | "Pause" |
*
* @param {Settings_Feed_PauseInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_pause = /** @type {((inputs?: Settings_Feed_PauseInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_PauseInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_pause(inputs)
	if (locale === "cs") return __cs.settings_feed_pause(inputs)
	return __en.settings_feed_pause(inputs)
});
/**
* | output |
* | --- |
* | "Pause feed {name}" |
*
* @param {Settings_Feed_Pause_NamedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_pause_named = /** @type {((inputs: Settings_Feed_Pause_NamedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Pause_NamedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_pause_named(inputs)
	if (locale === "cs") return __cs.settings_feed_pause_named(inputs)
	return __en.settings_feed_pause_named(inputs)
});
/**
* | reason | output |
* | --- | --- |
* | "manual" | "Paused" |
* | "owner_lost" | "Paused: whoever saved it last can no longer schedule posts" |
* | "fetch_failing" | "Paused: the feed has failed for 24 hours" |
* | * | "Paused" |
*
* @param {Settings_Feed_PausedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_paused = /** @type {((inputs: Settings_Feed_PausedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_PausedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_paused(inputs)
	if (locale === "cs") return __cs.settings_feed_paused(inputs)
	return __en.settings_feed_paused(inputs)
});
/**
* | output |
* | --- |
* | "Feed paused" |
*
* @param {Settings_Feed_Paused_ToastInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_paused_toast = /** @type {((inputs?: Settings_Feed_Paused_ToastInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Paused_ToastInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_paused_toast(inputs)
	if (locale === "cs") return __cs.settings_feed_paused_toast(inputs)
	return __en.settings_feed_paused_toast(inputs)
});
/**
* | output |
* | --- |
* | "the link to the item" |
*
* @param {Settings_Feed_Placeholder_LinkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_placeholder_link = /** @type {((inputs?: Settings_Feed_Placeholder_LinkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Placeholder_LinkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_placeholder_link(inputs)
	if (locale === "cs") return __cs.settings_feed_placeholder_link(inputs)
	return __en.settings_feed_placeholder_link(inputs)
});
/**
* | output |
* | --- |
* | "a short summary of the item, up to 500 characters" |
*
* @param {Settings_Feed_Placeholder_SummaryInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_placeholder_summary = /** @type {((inputs?: Settings_Feed_Placeholder_SummaryInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Placeholder_SummaryInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_placeholder_summary(inputs)
	if (locale === "cs") return __cs.settings_feed_placeholder_summary(inputs)
	return __en.settings_feed_placeholder_summary(inputs)
});
/**
* | output |
* | --- |
* | "the item's title" |
*
* @param {Settings_Feed_Placeholder_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_placeholder_title = /** @type {((inputs?: Settings_Feed_Placeholder_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Placeholder_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_placeholder_title(inputs)
	if (locale === "cs") return __cs.settings_feed_placeholder_title(inputs)
	return __en.settings_feed_placeholder_title(inputs)
});
/**
* | output |
* | --- |
* | "You can use:" |
*
* @param {Settings_Feed_PlaceholdersInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_placeholders = /** @type {((inputs?: Settings_Feed_PlaceholdersInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_PlaceholdersInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_placeholders(inputs)
	if (locale === "cs") return __cs.settings_feed_placeholders(inputs)
	return __en.settings_feed_placeholders(inputs)
});
/**
* | output |
* | --- |
* | "Resume" |
*
* @param {Settings_Feed_ResumeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_resume = /** @type {((inputs?: Settings_Feed_ResumeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_ResumeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_resume(inputs)
	if (locale === "cs") return __cs.settings_feed_resume(inputs)
	return __en.settings_feed_resume(inputs)
});
/**
* | output |
* | --- |
* | "Resume feed {name}" |
*
* @param {Settings_Feed_Resume_NamedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_resume_named = /** @type {((inputs: Settings_Feed_Resume_NamedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Resume_NamedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_resume_named(inputs)
	if (locale === "cs") return __cs.settings_feed_resume_named(inputs)
	return __en.settings_feed_resume_named(inputs)
});
/**
* | output |
* | --- |
* | "Feed resumed" |
*
* @param {Settings_Feed_ResumedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_resumed = /** @type {((inputs?: Settings_Feed_ResumedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_ResumedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_resumed(inputs)
	if (locale === "cs") return __cs.settings_feed_resumed(inputs)
	return __en.settings_feed_resumed(inputs)
});
/**
* | output |
* | --- |
* | "Feed saved" |
*
* @param {Settings_Feed_SavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_saved = /** @type {((inputs?: Settings_Feed_SavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_SavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_saved(inputs)
	if (locale === "cs") return __cs.settings_feed_saved(inputs)
	return __en.settings_feed_saved(inputs)
});
/**
* | output |
* | --- |
* | "Post text" |
*
* @param {Settings_Feed_TemplateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_template = /** @type {((inputs?: Settings_Feed_TemplateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_TemplateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_template(inputs)
	if (locale === "cs") return __cs.settings_feed_template(inputs)
	return __en.settings_feed_template(inputs)
});
/**
* | output |
* | --- |
* | "The post text is empty or too long." |
*
* @param {Settings_Feed_Template_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_template_invalid = /** @type {((inputs?: Settings_Feed_Template_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Template_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_template_invalid(inputs)
	if (locale === "cs") return __cs.settings_feed_template_invalid(inputs)
	return __en.settings_feed_template_invalid(inputs)
});
/**
* | output |
* | --- |
* | "The feed couldn't be fetched. Check the link and try again." |
*
* @param {Settings_Feed_UnreachableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_unreachable = /** @type {((inputs?: Settings_Feed_UnreachableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_UnreachableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_unreachable(inputs)
	if (locale === "cs") return __cs.settings_feed_unreachable(inputs)
	return __en.settings_feed_unreachable(inputs)
});
/**
* | output |
* | --- |
* | "Feed URL" |
*
* @param {Settings_Feed_UrlInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_url = /** @type {((inputs?: Settings_Feed_UrlInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_UrlInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_url(inputs)
	if (locale === "cs") return __cs.settings_feed_url(inputs)
	return __en.settings_feed_url(inputs)
});
/**
* | output |
* | --- |
* | "Enter an https link without a user name or password." |
*
* @param {Settings_Feed_Url_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feed_url_invalid = /** @type {((inputs?: Settings_Feed_Url_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feed_Url_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feed_url_invalid(inputs)
	if (locale === "cs") return __cs.settings_feed_url_invalid(inputs)
	return __en.settings_feed_url_invalid(inputs)
});
/**
* | output |
* | --- |
* | "No feeds yet." |
*
* @param {Settings_Feeds_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feeds_empty = /** @type {((inputs?: Settings_Feeds_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feeds_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feeds_empty(inputs)
	if (locale === "cs") return __cs.settings_feeds_empty(inputs)
	return __en.settings_feeds_empty(inputs)
});
/**
* | output |
* | --- |
* | "Turn each new item of an RSS or Atom feed, such as a blog or a newsletter, into a post on your channels." |
*
* @param {Settings_Feeds_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feeds_intro = /** @type {((inputs?: Settings_Feeds_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feeds_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feeds_intro(inputs)
	if (locale === "cs") return __cs.settings_feeds_intro(inputs)
	return __en.settings_feeds_intro(inputs)
});
/**
* | output |
* | --- |
* | "Feeds" |
*
* @param {Settings_Feeds_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_feeds_title = /** @type {((inputs?: Settings_Feeds_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Feeds_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_feeds_title(inputs)
	if (locale === "cs") return __cs.settings_feeds_title(inputs)
	return __en.settings_feeds_title(inputs)
});
/**
* | output |
* | --- |
* | "Add group" |
*
* @param {Settings_Group_AddInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_add = /** @type {((inputs?: Settings_Group_AddInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_AddInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_add(inputs)
	if (locale === "cs") return __cs.settings_group_add(inputs)
	return __en.settings_group_add(inputs)
});
/**
* | output |
* | --- |
* | "Cancel" |
*
* @param {Settings_Group_CancelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_cancel = /** @type {((inputs?: Settings_Group_CancelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_CancelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_cancel(inputs)
	if (locale === "cs") return __cs.settings_group_cancel(inputs)
	return __en.settings_group_cancel(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} channel" |
* | * | "{count} channels" |
*
* @param {Settings_Group_ChannelsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_channels = /** @type {((inputs: Settings_Group_ChannelsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_ChannelsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_channels(inputs)
	if (locale === "cs") return __cs.settings_group_channels(inputs)
	return __en.settings_group_channels(inputs)
});
/**
* | output |
* | --- |
* | "Group {name} added" |
*
* @param {Settings_Group_CreatedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_created = /** @type {((inputs: Settings_Group_CreatedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_CreatedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_created(inputs)
	if (locale === "cs") return __cs.settings_group_created(inputs)
	return __en.settings_group_created(inputs)
});
/**
* | output |
* | --- |
* | "Delete group {name}" |
*
* @param {Settings_Group_DeleteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_delete = /** @type {((inputs: Settings_Group_DeleteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_DeleteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_delete(inputs)
	if (locale === "cs") return __cs.settings_group_delete(inputs)
	return __en.settings_group_delete(inputs)
});
/**
* | output |
* | --- |
* | "Posts keep their channels. Only the group goes away." |
*
* @param {Settings_Group_Delete_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_delete_body = /** @type {((inputs?: Settings_Group_Delete_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Delete_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_delete_body(inputs)
	if (locale === "cs") return __cs.settings_group_delete_body(inputs)
	return __en.settings_group_delete_body(inputs)
});
/**
* | output |
* | --- |
* | "Delete group" |
*
* @param {Settings_Group_Delete_ConfirmInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_delete_confirm = /** @type {((inputs?: Settings_Group_Delete_ConfirmInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Delete_ConfirmInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_delete_confirm(inputs)
	if (locale === "cs") return __cs.settings_group_delete_confirm(inputs)
	return __en.settings_group_delete_confirm(inputs)
});
/**
* | output |
* | --- |
* | "Delete group “{name}”?" |
*
* @param {Settings_Group_Delete_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_delete_title = /** @type {((inputs: Settings_Group_Delete_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Delete_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_delete_title(inputs)
	if (locale === "cs") return __cs.settings_group_delete_title(inputs)
	return __en.settings_group_delete_title(inputs)
});
/**
* | output |
* | --- |
* | "Group deleted" |
*
* @param {Settings_Group_DeletedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_deleted = /** @type {((inputs?: Settings_Group_DeletedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_DeletedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_deleted(inputs)
	if (locale === "cs") return __cs.settings_group_deleted(inputs)
	return __en.settings_group_deleted(inputs)
});
/**
* | output |
* | --- |
* | "Done" |
*
* @param {Settings_Group_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_done = /** @type {((inputs?: Settings_Group_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_done(inputs)
	if (locale === "cs") return __cs.settings_group_done(inputs)
	return __en.settings_group_done(inputs)
});
/**
* | output |
* | --- |
* | "Keep group" |
*
* @param {Settings_Group_KeepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_keep = /** @type {((inputs?: Settings_Group_KeepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_KeepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_keep(inputs)
	if (locale === "cs") return __cs.settings_group_keep(inputs)
	return __en.settings_group_keep(inputs)
});
/**
* | output |
* | --- |
* | "Channels" |
*
* @param {Settings_Group_MembersInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_members = /** @type {((inputs?: Settings_Group_MembersInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_MembersInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_members(inputs)
	if (locale === "cs") return __cs.settings_group_members(inputs)
	return __en.settings_group_members(inputs)
});
/**
* | output |
* | --- |
* | "Channels of group {name}" |
*
* @param {Settings_Group_Members_OfInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_members_of = /** @type {((inputs: Settings_Group_Members_OfInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Members_OfInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_members_of(inputs)
	if (locale === "cs") return __cs.settings_group_members_of(inputs)
	return __en.settings_group_members_of(inputs)
});
/**
* | output |
* | --- |
* | "Name of group {name}" |
*
* @param {Settings_Group_NameInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_name = /** @type {((inputs: Settings_Group_NameInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_NameInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_name(inputs)
	if (locale === "cs") return __cs.settings_group_name(inputs)
	return __en.settings_group_name(inputs)
});
/**
* | output |
* | --- |
* | "Enter a name of 1 to 120 characters." |
*
* @param {Settings_Group_Name_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_name_invalid = /** @type {((inputs?: Settings_Group_Name_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Name_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_name_invalid(inputs)
	if (locale === "cs") return __cs.settings_group_name_invalid(inputs)
	return __en.settings_group_name_invalid(inputs)
});
/**
* | output |
* | --- |
* | "Group name" |
*
* @param {Settings_Group_Name_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_name_label = /** @type {((inputs?: Settings_Group_Name_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Name_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_name_label(inputs)
	if (locale === "cs") return __cs.settings_group_name_label(inputs)
	return __en.settings_group_name_label(inputs)
});
/**
* | output |
* | --- |
* | "A group with this name already exists." |
*
* @param {Settings_Group_Name_TakenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_name_taken = /** @type {((inputs?: Settings_Group_Name_TakenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Name_TakenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_name_taken(inputs)
	if (locale === "cs") return __cs.settings_group_name_taken(inputs)
	return __en.settings_group_name_taken(inputs)
});
/**
* | output |
* | --- |
* | "New group" |
*
* @param {Settings_Group_NewInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_new = /** @type {((inputs?: Settings_Group_NewInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_NewInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_new(inputs)
	if (locale === "cs") return __cs.settings_group_new(inputs)
	return __en.settings_group_new(inputs)
});
/**
* | output |
* | --- |
* | "Connect a channel first." |
*
* @param {Settings_Group_No_ChannelsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_no_channels = /** @type {((inputs?: Settings_Group_No_ChannelsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_No_ChannelsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_no_channels(inputs)
	if (locale === "cs") return __cs.settings_group_no_channels(inputs)
	return __en.settings_group_no_channels(inputs)
});
/**
* | output |
* | --- |
* | "Preset" |
*
* @param {Settings_Group_PresetInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset = /** @type {((inputs?: Settings_Group_PresetInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_PresetInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset(inputs)
	if (locale === "cs") return __cs.settings_group_preset(inputs)
	return __en.settings_group_preset(inputs)
});
/**
* | output |
* | --- |
* | "Audience" |
*
* @param {Settings_Group_Preset_AudienceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_audience = /** @type {((inputs?: Settings_Group_Preset_AudienceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_AudienceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_audience(inputs)
	if (locale === "cs") return __cs.settings_group_preset_audience(inputs)
	return __en.settings_group_preset_audience(inputs)
});
/**
* | output |
* | --- |
* | "Board" |
*
* @param {Settings_Group_Preset_BoardInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_board = /** @type {((inputs?: Settings_Group_Preset_BoardInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_BoardInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_board(inputs)
	if (locale === "cs") return __cs.settings_group_preset_board(inputs)
	return __en.settings_group_preset_board(inputs)
});
/**
* | output |
* | --- |
* | "A starter text and channel settings for new posts. The composer fills them in when you add this group." |
*
* @param {Settings_Group_Preset_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_intro = /** @type {((inputs?: Settings_Group_Preset_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_intro(inputs)
	if (locale === "cs") return __cs.settings_group_preset_intro(inputs)
	return __en.settings_group_preset_intro(inputs)
});
/**
* | output |
* | --- |
* | "Made for kids" |
*
* @param {Settings_Group_Preset_KidsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_kids = /** @type {((inputs?: Settings_Group_Preset_KidsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_KidsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_kids(inputs)
	if (locale === "cs") return __cs.settings_group_preset_kids(inputs)
	return __en.settings_group_preset_kids(inputs)
});
/**
* | output |
* | --- |
* | "This account has no public boards. Create one on Pinterest, then connect the channel again." |
*
* @param {Settings_Group_Preset_No_BoardsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_no_boards = /** @type {((inputs?: Settings_Group_Preset_No_BoardsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_No_BoardsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_no_boards(inputs)
	if (locale === "cs") return __cs.settings_group_preset_no_boards(inputs)
	return __en.settings_group_preset_no_boards(inputs)
});
/**
* | output |
* | --- |
* | "No channel in this group has settings to save." |
*
* @param {Settings_Group_Preset_No_SettingsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_no_settings = /** @type {((inputs?: Settings_Group_Preset_No_SettingsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_No_SettingsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_no_settings(inputs)
	if (locale === "cs") return __cs.settings_group_preset_no_settings(inputs)
	return __en.settings_group_preset_no_settings(inputs)
});
/**
* | output |
* | --- |
* | "Not made for kids" |
*
* @param {Settings_Group_Preset_Not_KidsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_not_kids = /** @type {((inputs?: Settings_Group_Preset_Not_KidsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_Not_KidsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_not_kids(inputs)
	if (locale === "cs") return __cs.settings_group_preset_not_kids(inputs)
	return __en.settings_group_preset_not_kids(inputs)
});
/**
* | output |
* | --- |
* | "Preset of group {name}" |
*
* @param {Settings_Group_Preset_OfInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_of = /** @type {((inputs: Settings_Group_Preset_OfInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_OfInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_of(inputs)
	if (locale === "cs") return __cs.settings_group_preset_of(inputs)
	return __en.settings_group_preset_of(inputs)
});
/**
* | output |
* | --- |
* | "Allow @everyone and @here" |
*
* @param {Settings_Group_Preset_Ping_EveryoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_ping_everyone = /** @type {((inputs?: Settings_Group_Preset_Ping_EveryoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_Ping_EveryoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_ping_everyone(inputs)
	if (locale === "cs") return __cs.settings_group_preset_ping_everyone(inputs)
	return __en.settings_group_preset_ping_everyone(inputs)
});
/**
* | output |
* | --- |
* | "Private" |
*
* @param {Settings_Group_Preset_PrivateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_private = /** @type {((inputs?: Settings_Group_Preset_PrivateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_PrivateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_private(inputs)
	if (locale === "cs") return __cs.settings_group_preset_private(inputs)
	return __en.settings_group_preset_private(inputs)
});
/**
* | output |
* | --- |
* | "Public" |
*
* @param {Settings_Group_Preset_PublicInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_public = /** @type {((inputs?: Settings_Group_Preset_PublicInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_PublicInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_public(inputs)
	if (locale === "cs") return __cs.settings_group_preset_public(inputs)
	return __en.settings_group_preset_public(inputs)
});
/**
* | output |
* | --- |
* | "Preset saved" |
*
* @param {Settings_Group_Preset_SavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_saved = /** @type {((inputs?: Settings_Group_Preset_SavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_SavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_saved(inputs)
	if (locale === "cs") return __cs.settings_group_preset_saved(inputs)
	return __en.settings_group_preset_saved(inputs)
});
/**
* | output |
* | --- |
* | "Send without notifications" |
*
* @param {Settings_Group_Preset_SilentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_silent = /** @type {((inputs?: Settings_Group_Preset_SilentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_SilentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_silent(inputs)
	if (locale === "cs") return __cs.settings_group_preset_silent(inputs)
	return __en.settings_group_preset_silent(inputs)
});
/**
* | output |
* | --- |
* | "Starter text" |
*
* @param {Settings_Group_Preset_TextInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_text = /** @type {((inputs?: Settings_Group_Preset_TextInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_TextInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_text(inputs)
	if (locale === "cs") return __cs.settings_group_preset_text(inputs)
	return __en.settings_group_preset_text(inputs)
});
/**
* | output |
* | --- |
* | "Add a text under Saved texts first." |
*
* @param {Settings_Group_Preset_Text_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_text_empty = /** @type {((inputs?: Settings_Group_Preset_Text_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_Text_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_text_empty(inputs)
	if (locale === "cs") return __cs.settings_group_preset_text_empty(inputs)
	return __en.settings_group_preset_text_empty(inputs)
});
/**
* | output |
* | --- |
* | "This saved text no longer exists. Choose another one." |
*
* @param {Settings_Group_Preset_Text_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_text_gone = /** @type {((inputs?: Settings_Group_Preset_Text_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_Text_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_text_gone(inputs)
	if (locale === "cs") return __cs.settings_group_preset_text_gone(inputs)
	return __en.settings_group_preset_text_gone(inputs)
});
/**
* | output |
* | --- |
* | "None" |
*
* @param {Settings_Group_Preset_Text_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_text_none = /** @type {((inputs?: Settings_Group_Preset_Text_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_Text_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_text_none(inputs)
	if (locale === "cs") return __cs.settings_group_preset_text_none(inputs)
	return __en.settings_group_preset_text_none(inputs)
});
/**
* | output |
* | --- |
* | "Unavailable text" |
*
* @param {Settings_Group_Preset_Text_UnavailableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_text_unavailable = /** @type {((inputs?: Settings_Group_Preset_Text_UnavailableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_Text_UnavailableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_text_unavailable(inputs)
	if (locale === "cs") return __cs.settings_group_preset_text_unavailable(inputs)
	return __en.settings_group_preset_text_unavailable(inputs)
});
/**
* | output |
* | --- |
* | "Unlisted" |
*
* @param {Settings_Group_Preset_UnlistedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_unlisted = /** @type {((inputs?: Settings_Group_Preset_UnlistedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_UnlistedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_unlisted(inputs)
	if (locale === "cs") return __cs.settings_group_preset_unlisted(inputs)
	return __en.settings_group_preset_unlisted(inputs)
});
/**
* | output |
* | --- |
* | "Not set" |
*
* @param {Settings_Group_Preset_UnsetInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_unset = /** @type {((inputs?: Settings_Group_Preset_UnsetInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_UnsetInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_unset(inputs)
	if (locale === "cs") return __cs.settings_group_preset_unset(inputs)
	return __en.settings_group_preset_unset(inputs)
});
/**
* | output |
* | --- |
* | "Visibility" |
*
* @param {Settings_Group_Preset_VisibilityInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_preset_visibility = /** @type {((inputs?: Settings_Group_Preset_VisibilityInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_Preset_VisibilityInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_preset_visibility(inputs)
	if (locale === "cs") return __cs.settings_group_preset_visibility(inputs)
	return __en.settings_group_preset_visibility(inputs)
});
/**
* | output |
* | --- |
* | "Group saved" |
*
* @param {Settings_Group_SavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_group_saved = /** @type {((inputs?: Settings_Group_SavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Group_SavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_group_saved(inputs)
	if (locale === "cs") return __cs.settings_group_saved(inputs)
	return __en.settings_group_saved(inputs)
});
/**
* | output |
* | --- |
* | "No groups yet." |
*
* @param {Settings_Groups_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_groups_empty = /** @type {((inputs?: Settings_Groups_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Groups_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_groups_empty(inputs)
	if (locale === "cs") return __cs.settings_groups_empty(inputs)
	return __en.settings_groups_empty(inputs)
});
/**
* | output |
* | --- |
* | "Save channels you often post to together as a group. In the composer, a group adds all its channels at once. Groups never change who can see or do what." |
*
* @param {Settings_Groups_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_groups_intro = /** @type {((inputs?: Settings_Groups_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Groups_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_groups_intro(inputs)
	if (locale === "cs") return __cs.settings_groups_intro(inputs)
	return __en.settings_groups_intro(inputs)
});
/**
* | output |
* | --- |
* | "Groups" |
*
* @param {Settings_Groups_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_groups_title = /** @type {((inputs?: Settings_Groups_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Groups_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_groups_title(inputs)
	if (locale === "cs") return __cs.settings_groups_title(inputs)
	return __en.settings_groups_title(inputs)
});
/**
* | output |
* | --- |
* | "In-app notifications always show in the bell." |
*
* @param {Settings_In_App_NoteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_in_app_note = /** @type {((inputs?: Settings_In_App_NoteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_In_App_NoteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_in_app_note(inputs)
	if (locale === "cs") return __cs.settings_in_app_note(inputs)
	return __en.settings_in_app_note(inputs)
});
/**
* | output |
* | --- |
* | "Your name wasn't saved. Try again." |
*
* @param {Settings_Name_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_name_failed = /** @type {((inputs?: Settings_Name_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Name_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_name_failed(inputs)
	if (locale === "cs") return __cs.settings_name_failed(inputs)
	return __en.settings_name_failed(inputs)
});
/**
* | output |
* | --- |
* | "Name saved." |
*
* @param {Settings_Name_SavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_name_saved = /** @type {((inputs?: Settings_Name_SavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Name_SavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_name_saved(inputs)
	if (locale === "cs") return __cs.settings_name_saved(inputs)
	return __en.settings_name_saved(inputs)
});
/**
* | output |
* | --- |
* | "Settings sections" |
*
* @param {Settings_Nav_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_nav_label = /** @type {((inputs?: Settings_Nav_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Nav_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_nav_label(inputs)
	if (locale === "cs") return __cs.settings_nav_label(inputs)
	return __en.settings_nav_label(inputs)
});
/**
* | output |
* | --- |
* | "No approval required" |
*
* @param {Settings_Not_RequiredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_not_required = /** @type {((inputs?: Settings_Not_RequiredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Not_RequiredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_not_required(inputs)
	if (locale === "cs") return __cs.settings_not_required(inputs)
	return __en.settings_not_required(inputs)
});
/**
* | output |
* | --- |
* | "Not set" |
*
* @param {Settings_Not_SetInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_not_set = /** @type {((inputs?: Settings_Not_SetInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Not_SetInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_not_set(inputs)
	if (locale === "cs") return __cs.settings_not_set(inputs)
	return __en.settings_not_set(inputs)
});
/**
* | output |
* | --- |
* | "Change password" |
*
* @param {Settings_Password_ChangeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_password_change = /** @type {((inputs?: Settings_Password_ChangeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Password_ChangeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_password_change(inputs)
	if (locale === "cs") return __cs.settings_password_change(inputs)
	return __en.settings_password_change(inputs)
});
/**
* | output |
* | --- |
* | "Password changed. Other devices were signed out." |
*
* @param {Settings_Password_ChangedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_password_changed = /** @type {((inputs?: Settings_Password_ChangedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Password_ChangedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_password_changed(inputs)
	if (locale === "cs") return __cs.settings_password_changed(inputs)
	return __en.settings_password_changed(inputs)
});
/**
* | output |
* | --- |
* | "Current password" |
*
* @param {Settings_Password_CurrentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_password_current = /** @type {((inputs?: Settings_Password_CurrentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Password_CurrentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_password_current(inputs)
	if (locale === "cs") return __cs.settings_password_current(inputs)
	return __en.settings_password_current(inputs)
});
/**
* | output |
* | --- |
* | "Your password wasn't changed. Try again." |
*
* @param {Settings_Password_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_password_failed = /** @type {((inputs?: Settings_Password_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Password_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_password_failed(inputs)
	if (locale === "cs") return __cs.settings_password_failed(inputs)
	return __en.settings_password_failed(inputs)
});
/**
* | output |
* | --- |
* | "The current password is incorrect." |
*
* @param {Settings_Password_IncorrectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_password_incorrect = /** @type {((inputs?: Settings_Password_IncorrectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Password_IncorrectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_password_incorrect(inputs)
	if (locale === "cs") return __cs.settings_password_incorrect(inputs)
	return __en.settings_password_incorrect(inputs)
});
/**
* | output |
* | --- |
* | "The current password or the code is incorrect." |
*
* @param {Settings_Password_Or_Code_IncorrectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_password_or_code_incorrect = /** @type {((inputs?: Settings_Password_Or_Code_IncorrectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Password_Or_Code_IncorrectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_password_or_code_incorrect(inputs)
	if (locale === "cs") return __cs.settings_password_or_code_incorrect(inputs)
	return __en.settings_password_or_code_incorrect(inputs)
});
/**
* | output |
* | --- |
* | "Repeat new password" |
*
* @param {Settings_Password_RepeatInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_password_repeat = /** @type {((inputs?: Settings_Password_RepeatInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Password_RepeatInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_password_repeat(inputs)
	if (locale === "cs") return __cs.settings_password_repeat(inputs)
	return __en.settings_password_repeat(inputs)
});
/**
* | output |
* | --- |
* | "Approval rules" |
*
* @param {Settings_Policy_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_policy_title = /** @type {((inputs?: Settings_Policy_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Policy_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_policy_title(inputs)
	if (locale === "cs") return __cs.settings_policy_title(inputs)
	return __en.settings_policy_title(inputs)
});
/**
* | output |
* | --- |
* | "Preferences" |
*
* @param {Settings_Preferences_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_preferences_title = /** @type {((inputs?: Settings_Preferences_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Preferences_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_preferences_title(inputs)
	if (locale === "cs") return __cs.settings_preferences_title(inputs)
	return __en.settings_preferences_title(inputs)
});
/**
* | output |
* | --- |
* | "Profile" |
*
* @param {Settings_Profile_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_profile_title = /** @type {((inputs?: Settings_Profile_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Profile_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_profile_title(inputs)
	if (locale === "cs") return __cs.settings_profile_title(inputs)
	return __en.settings_profile_title(inputs)
});
/**
* | output |
* | --- |
* | "Network app setup guides need your email in KRONAUT_INSTANCE_ADMINS." |
*
* @param {Settings_Provider_Guides_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_provider_guides_hint = /** @type {((inputs?: Settings_Provider_Guides_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Provider_Guides_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_provider_guides_hint(inputs)
	if (locale === "cs") return __cs.settings_provider_guides_hint(inputs)
	return __en.settings_provider_guides_hint(inputs)
});
/**
* | output |
* | --- |
* | "Self-hosting guide" |
*
* @param {Settings_Provider_Guides_Hint_LinkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_provider_guides_hint_link = /** @type {((inputs?: Settings_Provider_Guides_Hint_LinkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Provider_Guides_Hint_LinkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_provider_guides_hint_link(inputs)
	if (locale === "cs") return __cs.settings_provider_guides_hint_link(inputs)
	return __en.settings_provider_guides_hint_link(inputs)
});
/**
* | output |
* | --- |
* | "Only owners and admins can change these settings." |
*
* @param {Settings_Read_OnlyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_read_only = /** @type {((inputs?: Settings_Read_OnlyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Read_OnlyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_read_only(inputs)
	if (locale === "cs") return __cs.settings_read_only(inputs)
	return __en.settings_read_only(inputs)
});
/**
* | output |
* | --- |
* | "Approvals needed" |
*
* @param {Settings_Required_ApprovalsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_required_approvals = /** @type {((inputs?: Settings_Required_ApprovalsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Required_ApprovalsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_required_approvals(inputs)
	if (locale === "cs") return __cs.settings_required_approvals(inputs)
	return __en.settings_required_approvals(inputs)
});
/**
* | output |
* | --- |
* | "Active" |
*
* @param {Settings_Review_Links_ActiveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_active = /** @type {((inputs?: Settings_Review_Links_ActiveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_ActiveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_active(inputs)
	if (locale === "cs") return __cs.settings_review_links_active(inputs)
	return __en.settings_review_links_active(inputs)
});
/**
* | output |
* | --- |
* | "Can comment" |
*
* @param {Settings_Review_Links_Can_CommentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_can_comment = /** @type {((inputs?: Settings_Review_Links_Can_CommentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_Can_CommentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_can_comment(inputs)
	if (locale === "cs") return __cs.settings_review_links_can_comment(inputs)
	return __en.settings_review_links_can_comment(inputs)
});
/**
* | output |
* | --- |
* | "Can approve and comment" |
*
* @param {Settings_Review_Links_Can_DecideInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_can_decide = /** @type {((inputs?: Settings_Review_Links_Can_DecideInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_Can_DecideInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_can_decide(inputs)
	if (locale === "cs") return __cs.settings_review_links_can_decide(inputs)
	return __en.settings_review_links_can_decide(inputs)
});
/**
* | output |
* | --- |
* | "Can approve" |
*
* @param {Settings_Review_Links_Can_Decide_OnlyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_can_decide_only = /** @type {((inputs?: Settings_Review_Links_Can_Decide_OnlyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_Can_Decide_OnlyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_can_decide_only(inputs)
	if (locale === "cs") return __cs.settings_review_links_can_decide_only(inputs)
	return __en.settings_review_links_can_decide_only(inputs)
});
/**
* | output |
* | --- |
* | "No review links yet. Select posts in the calendar's list view and share them for review." |
*
* @param {Settings_Review_Links_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_empty = /** @type {((inputs?: Settings_Review_Links_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_empty(inputs)
	if (locale === "cs") return __cs.settings_review_links_empty(inputs)
	return __en.settings_review_links_empty(inputs)
});
/**
* | output |
* | --- |
* | "Ended {when}" |
*
* @param {Settings_Review_Links_EndedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_ended = /** @type {((inputs: Settings_Review_Links_EndedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_EndedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_ended(inputs)
	if (locale === "cs") return __cs.settings_review_links_ended(inputs)
	return __en.settings_review_links_ended(inputs)
});
/**
* | output |
* | --- |
* | "Expired" |
*
* @param {Settings_Review_Links_ExpiredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_expired = /** @type {((inputs?: Settings_Review_Links_ExpiredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_ExpiredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_expired(inputs)
	if (locale === "cs") return __cs.settings_review_links_expired(inputs)
	return __en.settings_review_links_expired(inputs)
});
/**
* | output |
* | --- |
* | "Links that let one person outside the workspace read posts, comment and, if you allowed it, approve. Make one from the calendar's list view." |
*
* @param {Settings_Review_Links_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_intro = /** @type {((inputs?: Settings_Review_Links_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_intro(inputs)
	if (locale === "cs") return __cs.settings_review_links_intro(inputs)
	return __en.settings_review_links_intro(inputs)
});
/**
* | output |
* | --- |
* | "Keep" |
*
* @param {Settings_Review_Links_KeepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_keep = /** @type {((inputs?: Settings_Review_Links_KeepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_KeepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_keep(inputs)
	if (locale === "cs") return __cs.settings_review_links_keep(inputs)
	return __en.settings_review_links_keep(inputs)
});
/**
* | output |
* | --- |
* | "Last opened {when}" |
*
* @param {Settings_Review_Links_Last_OpenedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_last_opened = /** @type {((inputs: Settings_Review_Links_Last_OpenedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_Last_OpenedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_last_opened(inputs)
	if (locale === "cs") return __cs.settings_review_links_last_opened(inputs)
	return __en.settings_review_links_last_opened(inputs)
});
/**
* | output |
* | --- |
* | "Not opened yet" |
*
* @param {Settings_Review_Links_Never_OpenedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_never_opened = /** @type {((inputs?: Settings_Review_Links_Never_OpenedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_Never_OpenedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_never_opened(inputs)
	if (locale === "cs") return __cs.settings_review_links_never_opened(inputs)
	return __en.settings_review_links_never_opened(inputs)
});
/**
* | output |
* | --- |
* | "Your role can't make or see review links." |
*
* @param {Settings_Review_Links_Not_AllowedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_not_allowed = /** @type {((inputs?: Settings_Review_Links_Not_AllowedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_Not_AllowedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_not_allowed(inputs)
	if (locale === "cs") return __cs.settings_review_links_not_allowed(inputs)
	return __en.settings_review_links_not_allowed(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} post" |
* | * | "{count} posts" |
*
* @param {Settings_Review_Links_PostsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_posts = /** @type {((inputs: Settings_Review_Links_PostsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_PostsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_posts(inputs)
	if (locale === "cs") return __cs.settings_review_links_posts(inputs)
	return __en.settings_review_links_posts(inputs)
});
/**
* | output |
* | --- |
* | "Read only" |
*
* @param {Settings_Review_Links_Read_OnlyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_read_only = /** @type {((inputs?: Settings_Review_Links_Read_OnlyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_Read_OnlyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_read_only(inputs)
	if (locale === "cs") return __cs.settings_review_links_read_only(inputs)
	return __en.settings_review_links_read_only(inputs)
});
/**
* | output |
* | --- |
* | "Revoke" |
*
* @param {Settings_Review_Links_RevokeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_revoke = /** @type {((inputs?: Settings_Review_Links_RevokeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_RevokeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_revoke(inputs)
	if (locale === "cs") return __cs.settings_review_links_revoke(inputs)
	return __en.settings_review_links_revoke(inputs)
});
/**
* | output |
* | --- |
* | "It stops working at once, and any approval given through it on an open request stops counting. You can't undo this." |
*
* @param {Settings_Review_Links_Revoke_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_revoke_body = /** @type {((inputs?: Settings_Review_Links_Revoke_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_Revoke_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_revoke_body(inputs)
	if (locale === "cs") return __cs.settings_review_links_revoke_body(inputs)
	return __en.settings_review_links_revoke_body(inputs)
});
/**
* | output |
* | --- |
* | "Revoke the link for {who}?" |
*
* @param {Settings_Review_Links_Revoke_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_revoke_title = /** @type {((inputs: Settings_Review_Links_Revoke_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_Revoke_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_revoke_title(inputs)
	if (locale === "cs") return __cs.settings_review_links_revoke_title(inputs)
	return __en.settings_review_links_revoke_title(inputs)
});
/**
* | output |
* | --- |
* | "Revoked" |
*
* @param {Settings_Review_Links_RevokedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_revoked = /** @type {((inputs?: Settings_Review_Links_RevokedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_RevokedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_revoked(inputs)
	if (locale === "cs") return __cs.settings_review_links_revoked(inputs)
	return __en.settings_review_links_revoked(inputs)
});
/**
* | output |
* | --- |
* | "Revoked {when}" |
*
* @param {Settings_Review_Links_Revoked_AtInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_revoked_at = /** @type {((inputs: Settings_Review_Links_Revoked_AtInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_Revoked_AtInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_revoked_at(inputs)
	if (locale === "cs") return __cs.settings_review_links_revoked_at(inputs)
	return __en.settings_review_links_revoked_at(inputs)
});
/**
* | output |
* | --- |
* | "The link for {who} is revoked" |
*
* @param {Settings_Review_Links_Revoked_ToastInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_revoked_toast = /** @type {((inputs: Settings_Review_Links_Revoked_ToastInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_Revoked_ToastInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_revoked_toast(inputs)
	if (locale === "cs") return __cs.settings_review_links_revoked_toast(inputs)
	return __en.settings_review_links_revoked_toast(inputs)
});
/**
* | output |
* | --- |
* | "Review links" |
*
* @param {Settings_Review_Links_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_title = /** @type {((inputs?: Settings_Review_Links_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_title(inputs)
	if (locale === "cs") return __cs.settings_review_links_title(inputs)
	return __en.settings_review_links_title(inputs)
});
/**
* | output |
* | --- |
* | "Works until {when}" |
*
* @param {Settings_Review_Links_UntilInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_review_links_until = /** @type {((inputs: Settings_Review_Links_UntilInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Review_Links_UntilInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_review_links_until(inputs)
	if (locale === "cs") return __cs.settings_review_links_until(inputs)
	return __en.settings_review_links_until(inputs)
});
/**
* | output |
* | --- |
* | "Approval settings saved." |
*
* @param {Settings_SavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved = /** @type {((inputs?: Settings_SavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_SavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved(inputs)
	if (locale === "cs") return __cs.settings_saved(inputs)
	return __en.settings_saved(inputs)
});
/**
* | output |
* | --- |
* | "Add saved text" |
*
* @param {Settings_Saved_Text_AddInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_text_add = /** @type {((inputs?: Settings_Saved_Text_AddInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Text_AddInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_text_add(inputs)
	if (locale === "cs") return __cs.settings_saved_text_add(inputs)
	return __en.settings_saved_text_add(inputs)
});
/**
* | output |
* | --- |
* | "Cancel" |
*
* @param {Settings_Saved_Text_CancelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_text_cancel = /** @type {((inputs?: Settings_Saved_Text_CancelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Text_CancelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_text_cancel(inputs)
	if (locale === "cs") return __cs.settings_saved_text_cancel(inputs)
	return __en.settings_saved_text_cancel(inputs)
});
/**
* | output |
* | --- |
* | "Delete saved text {name}" |
*
* @param {Settings_Saved_Text_DeleteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_text_delete = /** @type {((inputs: Settings_Saved_Text_DeleteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Text_DeleteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_text_delete(inputs)
	if (locale === "cs") return __cs.settings_saved_text_delete(inputs)
	return __en.settings_saved_text_delete(inputs)
});
/**
* | output |
* | --- |
* | "Posts that already used it keep their text. Groups that start with it lose their starter text." |
*
* @param {Settings_Saved_Text_Delete_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_text_delete_body = /** @type {((inputs?: Settings_Saved_Text_Delete_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Text_Delete_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_text_delete_body(inputs)
	if (locale === "cs") return __cs.settings_saved_text_delete_body(inputs)
	return __en.settings_saved_text_delete_body(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} channel loses it as its signature." |
* | * | "{count} channels lose it as their signature." |
*
* @param {Settings_Saved_Text_Delete_ChannelsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_text_delete_channels = /** @type {((inputs: Settings_Saved_Text_Delete_ChannelsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Text_Delete_ChannelsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_text_delete_channels(inputs)
	if (locale === "cs") return __cs.settings_saved_text_delete_channels(inputs)
	return __en.settings_saved_text_delete_channels(inputs)
});
/**
* | output |
* | --- |
* | "Delete saved text" |
*
* @param {Settings_Saved_Text_Delete_ConfirmInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_text_delete_confirm = /** @type {((inputs?: Settings_Saved_Text_Delete_ConfirmInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Text_Delete_ConfirmInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_text_delete_confirm(inputs)
	if (locale === "cs") return __cs.settings_saved_text_delete_confirm(inputs)
	return __en.settings_saved_text_delete_confirm(inputs)
});
/**
* | output |
* | --- |
* | "Delete saved text “{name}”?" |
*
* @param {Settings_Saved_Text_Delete_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_text_delete_title = /** @type {((inputs: Settings_Saved_Text_Delete_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Text_Delete_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_text_delete_title(inputs)
	if (locale === "cs") return __cs.settings_saved_text_delete_title(inputs)
	return __en.settings_saved_text_delete_title(inputs)
});
/**
* | output |
* | --- |
* | "Text deleted" |
*
* @param {Settings_Saved_Text_DeletedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_text_deleted = /** @type {((inputs?: Settings_Saved_Text_DeletedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Text_DeletedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_text_deleted(inputs)
	if (locale === "cs") return __cs.settings_saved_text_deleted(inputs)
	return __en.settings_saved_text_deleted(inputs)
});
/**
* | output |
* | --- |
* | "Edit" |
*
* @param {Settings_Saved_Text_EditInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_text_edit = /** @type {((inputs?: Settings_Saved_Text_EditInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Text_EditInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_text_edit(inputs)
	if (locale === "cs") return __cs.settings_saved_text_edit(inputs)
	return __en.settings_saved_text_edit(inputs)
});
/**
* | output |
* | --- |
* | "Edit saved text {name}" |
*
* @param {Settings_Saved_Text_Edit_NamedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_text_edit_named = /** @type {((inputs: Settings_Saved_Text_Edit_NamedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Text_Edit_NamedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_text_edit_named(inputs)
	if (locale === "cs") return __cs.settings_saved_text_edit_named(inputs)
	return __en.settings_saved_text_edit_named(inputs)
});
/**
* | output |
* | --- |
* | "A saved text with this name already exists." |
*
* @param {Settings_Saved_Text_ExistsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_text_exists = /** @type {((inputs?: Settings_Saved_Text_ExistsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Text_ExistsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_text_exists(inputs)
	if (locale === "cs") return __cs.settings_saved_text_exists(inputs)
	return __en.settings_saved_text_exists(inputs)
});
/**
* | output |
* | --- |
* | "This text is empty or too long." |
*
* @param {Settings_Saved_Text_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_text_invalid = /** @type {((inputs?: Settings_Saved_Text_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Text_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_text_invalid(inputs)
	if (locale === "cs") return __cs.settings_saved_text_invalid(inputs)
	return __en.settings_saved_text_invalid(inputs)
});
/**
* | output |
* | --- |
* | "Keep saved text" |
*
* @param {Settings_Saved_Text_KeepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_text_keep = /** @type {((inputs?: Settings_Saved_Text_KeepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Text_KeepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_text_keep(inputs)
	if (locale === "cs") return __cs.settings_saved_text_keep(inputs)
	return __en.settings_saved_text_keep(inputs)
});
/**
* | output |
* | --- |
* | "This workspace has reached its limit of saved texts. Delete one first." |
*
* @param {Settings_Saved_Text_LimitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_text_limit = /** @type {((inputs?: Settings_Saved_Text_LimitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Text_LimitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_text_limit(inputs)
	if (locale === "cs") return __cs.settings_saved_text_limit(inputs)
	return __en.settings_saved_text_limit(inputs)
});
/**
* | output |
* | --- |
* | "Name" |
*
* @param {Settings_Saved_Text_NameInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_text_name = /** @type {((inputs?: Settings_Saved_Text_NameInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Text_NameInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_text_name(inputs)
	if (locale === "cs") return __cs.settings_saved_text_name(inputs)
	return __en.settings_saved_text_name(inputs)
});
/**
* | output |
* | --- |
* | "This name is empty or too long." |
*
* @param {Settings_Saved_Text_Name_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_text_name_invalid = /** @type {((inputs?: Settings_Saved_Text_Name_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Text_Name_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_text_name_invalid(inputs)
	if (locale === "cs") return __cs.settings_saved_text_name_invalid(inputs)
	return __en.settings_saved_text_name_invalid(inputs)
});
/**
* | output |
* | --- |
* | "Text saved" |
*
* @param {Settings_Saved_Text_SavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_text_saved = /** @type {((inputs?: Settings_Saved_Text_SavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Text_SavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_text_saved(inputs)
	if (locale === "cs") return __cs.settings_saved_text_saved(inputs)
	return __en.settings_saved_text_saved(inputs)
});
/**
* | output |
* | --- |
* | "Text" |
*
* @param {Settings_Saved_Text_TextInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_text_text = /** @type {((inputs?: Settings_Saved_Text_TextInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Text_TextInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_text_text(inputs)
	if (locale === "cs") return __cs.settings_saved_text_text(inputs)
	return __en.settings_saved_text_text(inputs)
});
/**
* | output |
* | --- |
* | "No saved texts yet." |
*
* @param {Settings_Saved_Texts_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_texts_empty = /** @type {((inputs?: Settings_Saved_Texts_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Texts_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_texts_empty(inputs)
	if (locale === "cs") return __cs.settings_saved_texts_empty(inputs)
	return __en.settings_saved_texts_empty(inputs)
});
/**
* | output |
* | --- |
* | "Reusable text for the whole workspace, such as a signature or a template. Insert it while writing a post." |
*
* @param {Settings_Saved_Texts_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_texts_intro = /** @type {((inputs?: Settings_Saved_Texts_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Texts_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_texts_intro(inputs)
	if (locale === "cs") return __cs.settings_saved_texts_intro(inputs)
	return __en.settings_saved_texts_intro(inputs)
});
/**
* | output |
* | --- |
* | "Saved texts" |
*
* @param {Settings_Saved_Texts_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saved_texts_title = /** @type {((inputs?: Settings_Saved_Texts_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Saved_Texts_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saved_texts_title(inputs)
	if (locale === "cs") return __cs.settings_saved_texts_title(inputs)
	return __en.settings_saved_texts_title(inputs)
});
/**
* | output |
* | --- |
* | "Saving…" |
*
* @param {Settings_SavingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_saving = /** @type {((inputs?: Settings_SavingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_SavingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_saving(inputs)
	if (locale === "cs") return __cs.settings_saving(inputs)
	return __en.settings_saving(inputs)
});
/**
* | output |
* | --- |
* | "API key" |
*
* @param {Settings_Short_Links_Api_KeyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_api_key = /** @type {((inputs?: Settings_Short_Links_Api_KeyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_Api_KeyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_api_key(inputs)
	if (locale === "cs") return __cs.settings_short_links_api_key(inputs)
	return __en.settings_short_links_api_key(inputs)
});
/**
* | output |
* | --- |
* | "The API key is too long or has characters that aren't allowed." |
*
* @param {Settings_Short_Links_Api_Key_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_api_key_invalid = /** @type {((inputs?: Settings_Short_Links_Api_Key_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_Api_Key_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_api_key_invalid(inputs)
	if (locale === "cs") return __cs.settings_short_links_api_key_invalid(inputs)
	return __en.settings_short_links_api_key_invalid(inputs)
});
/**
* | output |
* | --- |
* | "Leave empty to keep the current key." |
*
* @param {Settings_Short_Links_Api_Key_KeepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_api_key_keep = /** @type {((inputs?: Settings_Short_Links_Api_Key_KeepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_Api_Key_KeepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_api_key_keep(inputs)
	if (locale === "cs") return __cs.settings_short_links_api_key_keep(inputs)
	return __en.settings_short_links_api_key_keep(inputs)
});
/**
* | output |
* | --- |
* | "Leave empty to keep the current key. If you change the base URL, enter the key again." |
*
* @param {Settings_Short_Links_Api_Key_Keep_Base_UrlInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_api_key_keep_base_url = /** @type {((inputs?: Settings_Short_Links_Api_Key_Keep_Base_UrlInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_Api_Key_Keep_Base_UrlInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_api_key_keep_base_url(inputs)
	if (locale === "cs") return __cs.settings_short_links_api_key_keep_base_url(inputs)
	return __en.settings_short_links_api_key_keep_base_url(inputs)
});
/**
* | output |
* | --- |
* | "No API key" |
*
* @param {Settings_Short_Links_Api_Key_MissingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_api_key_missing = /** @type {((inputs?: Settings_Short_Links_Api_Key_MissingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_Api_Key_MissingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_api_key_missing(inputs)
	if (locale === "cs") return __cs.settings_short_links_api_key_missing(inputs)
	return __en.settings_short_links_api_key_missing(inputs)
});
/**
* | output |
* | --- |
* | "Enter the API key again to use the new base URL." |
*
* @param {Settings_Short_Links_Api_Key_RequiredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_api_key_required = /** @type {((inputs?: Settings_Short_Links_Api_Key_RequiredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_Api_Key_RequiredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_api_key_required(inputs)
	if (locale === "cs") return __cs.settings_short_links_api_key_required(inputs)
	return __en.settings_short_links_api_key_required(inputs)
});
/**
* | output |
* | --- |
* | "API key set" |
*
* @param {Settings_Short_Links_Api_Key_SetInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_api_key_set = /** @type {((inputs?: Settings_Short_Links_Api_Key_SetInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_Api_Key_SetInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_api_key_set(inputs)
	if (locale === "cs") return __cs.settings_short_links_api_key_set(inputs)
	return __en.settings_short_links_api_key_set(inputs)
});
/**
* | output |
* | --- |
* | "Base URL" |
*
* @param {Settings_Short_Links_Base_UrlInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_base_url = /** @type {((inputs?: Settings_Short_Links_Base_UrlInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_Base_UrlInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_base_url(inputs)
	if (locale === "cs") return __cs.settings_short_links_base_url(inputs)
	return __en.settings_short_links_base_url(inputs)
});
/**
* | output |
* | --- |
* | "https://kutt.to or your own instance" |
*
* @param {Settings_Short_Links_Base_Url_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_base_url_hint = /** @type {((inputs?: Settings_Short_Links_Base_Url_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_Base_Url_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_base_url_hint(inputs)
	if (locale === "cs") return __cs.settings_short_links_base_url_hint(inputs)
	return __en.settings_short_links_base_url_hint(inputs)
});
/**
* | output |
* | --- |
* | "Enter an https link, such as https://kutt.to or your own instance, without a user name, password or query. kutt.it isn't supported." |
*
* @param {Settings_Short_Links_Base_Url_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_base_url_invalid = /** @type {((inputs?: Settings_Short_Links_Base_Url_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_Base_Url_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_base_url_invalid(inputs)
	if (locale === "cs") return __cs.settings_short_links_base_url_invalid(inputs)
	return __en.settings_short_links_base_url_invalid(inputs)
});
/**
* | output |
* | --- |
* | "Cancel" |
*
* @param {Settings_Short_Links_CancelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_cancel = /** @type {((inputs?: Settings_Short_Links_CancelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_CancelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_cancel(inputs)
	if (locale === "cs") return __cs.settings_short_links_cancel(inputs)
	return __en.settings_short_links_cancel(inputs)
});
/**
* | output |
* | --- |
* | "Checking key…" |
*
* @param {Settings_Short_Links_CheckingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_checking = /** @type {((inputs?: Settings_Short_Links_CheckingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_CheckingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_checking(inputs)
	if (locale === "cs") return __cs.settings_short_links_checking(inputs)
	return __en.settings_short_links_checking(inputs)
});
/**
* | output |
* | --- |
* | "The shortener was changed in the meantime. Reload the page and try again." |
*
* @param {Settings_Short_Links_ConflictInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_conflict = /** @type {((inputs?: Settings_Short_Links_ConflictInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_ConflictInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_conflict(inputs)
	if (locale === "cs") return __cs.settings_short_links_conflict(inputs)
	return __en.settings_short_links_conflict(inputs)
});
/**
* | output |
* | --- |
* | "Connect" |
*
* @param {Settings_Short_Links_ConnectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_connect = /** @type {((inputs?: Settings_Short_Links_ConnectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_ConnectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_connect(inputs)
	if (locale === "cs") return __cs.settings_short_links_connect(inputs)
	return __en.settings_short_links_connect(inputs)
});
/**
* | output |
* | --- |
* | "Connect a shortener" |
*
* @param {Settings_Short_Links_Connect_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_connect_title = /** @type {((inputs?: Settings_Short_Links_Connect_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_Connect_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_connect_title(inputs)
	if (locale === "cs") return __cs.settings_short_links_connect_title(inputs)
	return __en.settings_short_links_connect_title(inputs)
});
/**
* | output |
* | --- |
* | "Shortener connected" |
*
* @param {Settings_Short_Links_ConnectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_connected = /** @type {((inputs?: Settings_Short_Links_ConnectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_ConnectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_connected(inputs)
	if (locale === "cs") return __cs.settings_short_links_connected(inputs)
	return __en.settings_short_links_connected(inputs)
});
/**
* | output |
* | --- |
* | "Shortener" |
*
* @param {Settings_Short_Links_Connected_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_connected_title = /** @type {((inputs?: Settings_Short_Links_Connected_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_Connected_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_connected_title(inputs)
	if (locale === "cs") return __cs.settings_short_links_connected_title(inputs)
	return __en.settings_short_links_connected_title(inputs)
});
/**
* | output |
* | --- |
* | "Custom domain (optional)" |
*
* @param {Settings_Short_Links_DomainInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_domain = /** @type {((inputs?: Settings_Short_Links_DomainInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_DomainInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_domain(inputs)
	if (locale === "cs") return __cs.settings_short_links_domain(inputs)
	return __en.settings_short_links_domain(inputs)
});
/**
* | output |
* | --- |
* | "Enter a host name such as go.example.com, without https:// or a path." |
*
* @param {Settings_Short_Links_Domain_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_domain_invalid = /** @type {((inputs?: Settings_Short_Links_Domain_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_Domain_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_domain_invalid(inputs)
	if (locale === "cs") return __cs.settings_short_links_domain_invalid(inputs)
	return __en.settings_short_links_domain_invalid(inputs)
});
/**
* | output |
* | --- |
* | "The service's default" |
*
* @param {Settings_Short_Links_Domain_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_domain_none = /** @type {((inputs?: Settings_Short_Links_Domain_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_Domain_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_domain_none(inputs)
	if (locale === "cs") return __cs.settings_short_links_domain_none(inputs)
	return __en.settings_short_links_domain_none(inputs)
});
/**
* | output |
* | --- |
* | "Edit" |
*
* @param {Settings_Short_Links_EditInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_edit = /** @type {((inputs?: Settings_Short_Links_EditInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_EditInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_edit(inputs)
	if (locale === "cs") return __cs.settings_short_links_edit(inputs)
	return __en.settings_short_links_edit(inputs)
});
/**
* | output |
* | --- |
* | "Edit shortener" |
*
* @param {Settings_Short_Links_Edit_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_edit_title = /** @type {((inputs?: Settings_Short_Links_Edit_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_Edit_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_edit_title(inputs)
	if (locale === "cs") return __cs.settings_short_links_edit_title(inputs)
	return __en.settings_short_links_edit_title(inputs)
});
/**
* | output |
* | --- |
* | "Shorten the links in scheduled posts through Dub or Kutt, with one short link per channel and UTM tags added. If the shortener can't be reached, a link is pu..." |
*
* @param {Settings_Short_Links_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_intro = /** @type {((inputs?: Settings_Short_Links_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_intro(inputs)
	if (locale === "cs") return __cs.settings_short_links_intro(inputs)
	return __en.settings_short_links_intro(inputs)
});
/**
* | output |
* | --- |
* | "Keep shortener" |
*
* @param {Settings_Short_Links_KeepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_keep = /** @type {((inputs?: Settings_Short_Links_KeepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_KeepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_keep(inputs)
	if (locale === "cs") return __cs.settings_short_links_keep(inputs)
	return __en.settings_short_links_keep(inputs)
});
/**
* | output |
* | --- |
* | "Service" |
*
* @param {Settings_Short_Links_ProviderInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_provider = /** @type {((inputs?: Settings_Short_Links_ProviderInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_ProviderInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_provider(inputs)
	if (locale === "cs") return __cs.settings_short_links_provider(inputs)
	return __en.settings_short_links_provider(inputs)
});
/**
* | provider | output |
* | --- | --- |
* | "dub" | "Dub" |
* | "kutt" | "Kutt" |
* | * | "Other" |
*
* @param {Settings_Short_Links_Provider_NameInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_provider_name = /** @type {((inputs: Settings_Short_Links_Provider_NameInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_Provider_NameInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_provider_name(inputs)
	if (locale === "cs") return __cs.settings_short_links_provider_name(inputs)
	return __en.settings_short_links_provider_name(inputs)
});
/**
* | output |
* | --- |
* | "Remove" |
*
* @param {Settings_Short_Links_RemoveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_remove = /** @type {((inputs?: Settings_Short_Links_RemoveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_RemoveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_remove(inputs)
	if (locale === "cs") return __cs.settings_short_links_remove(inputs)
	return __en.settings_short_links_remove(inputs)
});
/**
* | output |
* | --- |
* | "Posts scheduled from now on keep their long links. Short links that already exist keep working." |
*
* @param {Settings_Short_Links_Remove_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_remove_body = /** @type {((inputs?: Settings_Short_Links_Remove_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_Remove_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_remove_body(inputs)
	if (locale === "cs") return __cs.settings_short_links_remove_body(inputs)
	return __en.settings_short_links_remove_body(inputs)
});
/**
* | output |
* | --- |
* | "Remove the shortener?" |
*
* @param {Settings_Short_Links_Remove_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_remove_title = /** @type {((inputs?: Settings_Short_Links_Remove_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_Remove_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_remove_title(inputs)
	if (locale === "cs") return __cs.settings_short_links_remove_title(inputs)
	return __en.settings_short_links_remove_title(inputs)
});
/**
* | output |
* | --- |
* | "Shortener removed" |
*
* @param {Settings_Short_Links_RemovedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_removed = /** @type {((inputs?: Settings_Short_Links_RemovedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_RemovedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_removed(inputs)
	if (locale === "cs") return __cs.settings_short_links_removed(inputs)
	return __en.settings_short_links_removed(inputs)
});
/**
* | output |
* | --- |
* | "Shortener saved" |
*
* @param {Settings_Short_Links_SavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_saved = /** @type {((inputs?: Settings_Short_Links_SavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_SavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_saved(inputs)
	if (locale === "cs") return __cs.settings_short_links_saved(inputs)
	return __en.settings_short_links_saved(inputs)
});
/**
* | output |
* | --- |
* | "Short links" |
*
* @param {Settings_Short_Links_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_title = /** @type {((inputs?: Settings_Short_Links_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_title(inputs)
	if (locale === "cs") return __cs.settings_short_links_title(inputs)
	return __en.settings_short_links_title(inputs)
});
/**
* | output |
* | --- |
* | "The service refused this API key." |
*
* @param {Settings_Short_Links_UnauthorizedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_unauthorized = /** @type {((inputs?: Settings_Short_Links_UnauthorizedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_UnauthorizedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_unauthorized(inputs)
	if (locale === "cs") return __cs.settings_short_links_unauthorized(inputs)
	return __en.settings_short_links_unauthorized(inputs)
});
/**
* | output |
* | --- |
* | "The service couldn't be reached. Check the address and try again." |
*
* @param {Settings_Short_Links_UnreachableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_short_links_unreachable = /** @type {((inputs?: Settings_Short_Links_UnreachableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Short_Links_UnreachableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_short_links_unreachable(inputs)
	if (locale === "cs") return __cs.settings_short_links_unreachable(inputs)
	return __en.settings_short_links_unreachable(inputs)
});
/**
* | output |
* | --- |
* | "Source code" |
*
* @param {Settings_Source_Code_LinkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_source_code_link = /** @type {((inputs?: Settings_Source_Code_LinkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Source_Code_LinkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_source_code_link(inputs)
	if (locale === "cs") return __cs.settings_source_code_link(inputs)
	return __en.settings_source_code_link(inputs)
});
/**
* | output |
* | --- |
* | "This brand is archived. Restore it to change its style." |
*
* @param {Settings_Style_ArchivedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_archived = /** @type {((inputs?: Settings_Style_ArchivedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_ArchivedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_archived(inputs)
	if (locale === "cs") return __cs.settings_style_archived(inputs)
	return __en.settings_style_archived(inputs)
});
/**
* | output |
* | --- |
* | "All brands" |
*
* @param {Settings_Style_BackInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_back = /** @type {((inputs?: Settings_Style_BackInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_BackInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_back(inputs)
	if (locale === "cs") return __cs.settings_style_back(inputs)
	return __en.settings_style_back(inputs)
});
/**
* | output |
* | --- |
* | "Someone else changed this style meanwhile. Load it to see their changes; yours will be lost." |
*
* @param {Settings_Style_ChangedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_changed = /** @type {((inputs?: Settings_Style_ChangedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_ChangedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_changed(inputs)
	if (locale === "cs") return __cs.settings_style_changed(inputs)
	return __en.settings_style_changed(inputs)
});
/**
* | output |
* | --- |
* | "Accent" |
*
* @param {Settings_Style_Color_AccentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_color_accent = /** @type {((inputs?: Settings_Style_Color_AccentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Color_AccentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_color_accent(inputs)
	if (locale === "cs") return __cs.settings_style_color_accent(inputs)
	return __en.settings_style_color_accent(inputs)
});
/**
* | output |
* | --- |
* | "Dark" |
*
* @param {Settings_Style_Color_DarkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_color_dark = /** @type {((inputs?: Settings_Style_Color_DarkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Color_DarkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_color_dark(inputs)
	if (locale === "cs") return __cs.settings_style_color_dark(inputs)
	return __en.settings_style_color_dark(inputs)
});
/**
* | output |
* | --- |
* | "Enter a color code such as #1A2B3C." |
*
* @param {Settings_Style_Color_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_color_invalid = /** @type {((inputs?: Settings_Style_Color_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Color_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_color_invalid(inputs)
	if (locale === "cs") return __cs.settings_style_color_invalid(inputs)
	return __en.settings_style_color_invalid(inputs)
});
/**
* | output |
* | --- |
* | "Light" |
*
* @param {Settings_Style_Color_LightInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_color_light = /** @type {((inputs?: Settings_Style_Color_LightInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Color_LightInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_color_light(inputs)
	if (locale === "cs") return __cs.settings_style_color_light(inputs)
	return __en.settings_style_color_light(inputs)
});
/**
* | output |
* | --- |
* | "Main" |
*
* @param {Settings_Style_Color_MainInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_color_main = /** @type {((inputs?: Settings_Style_Color_MainInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Color_MainInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_color_main(inputs)
	if (locale === "cs") return __cs.settings_style_color_main(inputs)
	return __en.settings_style_color_main(inputs)
});
/**
* | output |
* | --- |
* | "Pick the color: {name}" |
*
* @param {Settings_Style_Color_PickInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_color_pick = /** @type {((inputs: Settings_Style_Color_PickInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Color_PickInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_color_pick(inputs)
	if (locale === "cs") return __cs.settings_style_color_pick(inputs)
	return __en.settings_style_color_pick(inputs)
});
/**
* | output |
* | --- |
* | "Colors" |
*
* @param {Settings_Style_ColorsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_colors = /** @type {((inputs?: Settings_Style_ColorsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_ColorsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_colors(inputs)
	if (locale === "cs") return __cs.settings_style_colors(inputs)
	return __en.settings_style_colors(inputs)
});
/**
* | output |
* | --- |
* | "12 June" |
*
* @param {Settings_Style_Example_DateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_example_date = /** @type {((inputs?: Settings_Style_Example_DateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Example_DateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_example_date(inputs)
	if (locale === "cs") return __cs.settings_style_example_date(inputs)
	return __en.settings_style_example_date(inputs)
});
/**
* | output |
* | --- |
* | "of our orders ship within a day" |
*
* @param {Settings_Style_Example_FactInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_example_fact = /** @type {((inputs?: Settings_Style_Example_FactInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Example_FactInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_example_fact(inputs)
	if (locale === "cs") return __cs.settings_style_example_fact(inputs)
	return __en.settings_style_example_fact(inputs)
});
/**
* | output |
* | --- |
* | "The new season starts today" |
*
* @param {Settings_Style_Example_HeadlineInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_example_headline = /** @type {((inputs?: Settings_Style_Example_HeadlineInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Example_HeadlineInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_example_headline(inputs)
	if (locale === "cs") return __cs.settings_style_example_headline(inputs)
	return __en.settings_style_example_headline(inputs)
});
/**
* | output |
* | --- |
* | "New in" |
*
* @param {Settings_Style_Example_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_example_label = /** @type {((inputs?: Settings_Style_Example_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Example_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_example_label(inputs)
	if (locale === "cs") return __cs.settings_style_example_label(inputs)
	return __en.settings_style_example_label(inputs)
});
/**
* | output |
* | --- |
* | "Alex Novak" |
*
* @param {Settings_Style_Example_NameInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_example_name = /** @type {((inputs?: Settings_Style_Example_NameInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Example_NameInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_example_name(inputs)
	if (locale === "cs") return __cs.settings_style_example_name(inputs)
	return __en.settings_style_example_name(inputs)
});
/**
* | output |
* | --- |
* | "87%" |
*
* @param {Settings_Style_Example_NumberInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_example_number = /** @type {((inputs?: Settings_Style_Example_NumberInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Example_NumberInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_example_number(inputs)
	if (locale === "cs") return __cs.settings_style_example_number(inputs)
	return __en.settings_style_example_number(inputs)
});
/**
* | output |
* | --- |
* | "Main hall" |
*
* @param {Settings_Style_Example_PlaceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_example_place = /** @type {((inputs?: Settings_Style_Example_PlaceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Example_PlaceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_example_place(inputs)
	if (locale === "cs") return __cs.settings_style_example_place(inputs)
	return __en.settings_style_example_place(inputs)
});
/**
* | output |
* | --- |
* | "Plan the week on Monday" |
*
* @param {Settings_Style_Example_Point1Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_example_point1 = /** @type {((inputs?: Settings_Style_Example_Point1Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Example_Point1Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_example_point1(inputs)
	if (locale === "cs") return __cs.settings_style_example_point1(inputs)
	return __en.settings_style_example_point1(inputs)
});
/**
* | output |
* | --- |
* | "Keep one idea per post" |
*
* @param {Settings_Style_Example_Point2Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_example_point2 = /** @type {((inputs?: Settings_Style_Example_Point2Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Example_Point2Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_example_point2(inputs)
	if (locale === "cs") return __cs.settings_style_example_point2(inputs)
	return __en.settings_style_example_point2(inputs)
});
/**
* | output |
* | --- |
* | "Reply within a day" |
*
* @param {Settings_Style_Example_Point3Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_example_point3 = /** @type {((inputs?: Settings_Style_Example_Point3Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Example_Point3Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_example_point3(inputs)
	if (locale === "cs") return __cs.settings_style_example_point3(inputs)
	return __en.settings_style_example_point3(inputs)
});
/**
* | output |
* | --- |
* | "€79" |
*
* @param {Settings_Style_Example_PriceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_example_price = /** @type {((inputs?: Settings_Style_Example_PriceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Example_PriceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_example_price(inputs)
	if (locale === "cs") return __cs.settings_style_example_price(inputs)
	return __en.settings_style_example_price(inputs)
});
/**
* | output |
* | --- |
* | "Everyday backpack" |
*
* @param {Settings_Style_Example_ProductInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_example_product = /** @type {((inputs?: Settings_Style_Example_ProductInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Example_ProductInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_example_product(inputs)
	if (locale === "cs") return __cs.settings_style_example_product(inputs)
	return __en.settings_style_example_product(inputs)
});
/**
* | output |
* | --- |
* | "We make fewer things, and we make them well." |
*
* @param {Settings_Style_Example_QuoteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_example_quote = /** @type {((inputs?: Settings_Style_Example_QuoteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Example_QuoteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_example_quote(inputs)
	if (locale === "cs") return __cs.settings_style_example_quote(inputs)
	return __en.settings_style_example_quote(inputs)
});
/**
* | output |
* | --- |
* | "Studio lead" |
*
* @param {Settings_Style_Example_RoleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_example_role = /** @type {((inputs?: Settings_Style_Example_RoleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Example_RoleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_example_role(inputs)
	if (locale === "cs") return __cs.settings_style_example_role(inputs)
	return __en.settings_style_example_role(inputs)
});
/**
* | output |
* | --- |
* | "Doors open at nine. Come early." |
*
* @param {Settings_Style_Example_TextInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_example_text = /** @type {((inputs?: Settings_Style_Example_TextInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Example_TextInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_example_text(inputs)
	if (locale === "cs") return __cs.settings_style_example_text(inputs)
	return __en.settings_style_example_text(inputs)
});
/**
* | output |
* | --- |
* | "Open studio night" |
*
* @param {Settings_Style_Example_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_example_title = /** @type {((inputs?: Settings_Style_Example_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Example_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_example_title(inputs)
	if (locale === "cs") return __cs.settings_style_example_title(inputs)
	return __en.settings_style_example_title(inputs)
});
/**
* | output |
* | --- |
* | "Headings" |
*
* @param {Settings_Style_Font_HeadingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_font_heading = /** @type {((inputs?: Settings_Style_Font_HeadingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Font_HeadingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_font_heading(inputs)
	if (locale === "cs") return __cs.settings_style_font_heading(inputs)
	return __en.settings_style_font_heading(inputs)
});
/**
* | output |
* | --- |
* | "Text" |
*
* @param {Settings_Style_Font_TextInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_font_text = /** @type {((inputs?: Settings_Style_Font_TextInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Font_TextInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_font_text(inputs)
	if (locale === "cs") return __cs.settings_style_font_text(inputs)
	return __en.settings_style_font_text(inputs)
});
/**
* | output |
* | --- |
* | "Fonts" |
*
* @param {Settings_Style_FontsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_fonts = /** @type {((inputs?: Settings_Style_FontsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_FontsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_fonts(inputs)
	if (locale === "cs") return __cs.settings_style_fonts(inputs)
	return __en.settings_style_fonts(inputs)
});
/**
* | output |
* | --- |
* | "Every image made for this brand gets this logo, these colors and these fonts. The tone tells connected agents how the brand writes." |
*
* @param {Settings_Style_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_intro = /** @type {((inputs?: Settings_Style_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_intro(inputs)
	if (locale === "cs") return __cs.settings_style_intro(inputs)
	return __en.settings_style_intro(inputs)
});
/**
* | output |
* | --- |
* | "Event" |
*
* @param {Settings_Style_Layout_EventInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_layout_event = /** @type {((inputs?: Settings_Style_Layout_EventInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Layout_EventInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_layout_event(inputs)
	if (locale === "cs") return __cs.settings_style_layout_event(inputs)
	return __en.settings_style_layout_event(inputs)
});
/**
* | output |
* | --- |
* | "Headline" |
*
* @param {Settings_Style_Layout_HeadlineInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_layout_headline = /** @type {((inputs?: Settings_Style_Layout_HeadlineInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Layout_HeadlineInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_layout_headline(inputs)
	if (locale === "cs") return __cs.settings_style_layout_headline(inputs)
	return __en.settings_style_layout_headline(inputs)
});
/**
* | output |
* | --- |
* | "List" |
*
* @param {Settings_Style_Layout_ListInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_layout_list = /** @type {((inputs?: Settings_Style_Layout_ListInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Layout_ListInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_layout_list(inputs)
	if (locale === "cs") return __cs.settings_style_layout_list(inputs)
	return __en.settings_style_layout_list(inputs)
});
/**
* | output |
* | --- |
* | "Number" |
*
* @param {Settings_Style_Layout_NumberInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_layout_number = /** @type {((inputs?: Settings_Style_Layout_NumberInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Layout_NumberInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_layout_number(inputs)
	if (locale === "cs") return __cs.settings_style_layout_number(inputs)
	return __en.settings_style_layout_number(inputs)
});
/**
* | output |
* | --- |
* | "Photo" |
*
* @param {Settings_Style_Layout_PhotoInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_layout_photo = /** @type {((inputs?: Settings_Style_Layout_PhotoInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Layout_PhotoInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_layout_photo(inputs)
	if (locale === "cs") return __cs.settings_style_layout_photo(inputs)
	return __en.settings_style_layout_photo(inputs)
});
/**
* | output |
* | --- |
* | "Product" |
*
* @param {Settings_Style_Layout_ProductInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_layout_product = /** @type {((inputs?: Settings_Style_Layout_ProductInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Layout_ProductInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_layout_product(inputs)
	if (locale === "cs") return __cs.settings_style_layout_product(inputs)
	return __en.settings_style_layout_product(inputs)
});
/**
* | output |
* | --- |
* | "Quote" |
*
* @param {Settings_Style_Layout_QuoteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_layout_quote = /** @type {((inputs?: Settings_Style_Layout_QuoteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Layout_QuoteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_layout_quote(inputs)
	if (locale === "cs") return __cs.settings_style_layout_quote(inputs)
	return __en.settings_style_layout_quote(inputs)
});
/**
* | output |
* | --- |
* | "Layouts" |
*
* @param {Settings_Style_LayoutsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_layouts = /** @type {((inputs?: Settings_Style_LayoutsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_LayoutsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_layouts(inputs)
	if (locale === "cs") return __cs.settings_style_layouts(inputs)
	return __en.settings_style_layouts(inputs)
});
/**
* | output |
* | --- |
* | "Choose the layouts this brand uses." |
*
* @param {Settings_Style_Layouts_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_layouts_hint = /** @type {((inputs?: Settings_Style_Layouts_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Layouts_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_layouts_hint(inputs)
	if (locale === "cs") return __cs.settings_style_layouts_hint(inputs)
	return __en.settings_style_layouts_hint(inputs)
});
/**
* | output |
* | --- |
* | "Choose at least one layout." |
*
* @param {Settings_Style_Layouts_MissingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_layouts_missing = /** @type {((inputs?: Settings_Style_Layouts_MissingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Layouts_MissingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_layouts_missing(inputs)
	if (locale === "cs") return __cs.settings_style_layouts_missing(inputs)
	return __en.settings_style_layouts_missing(inputs)
});
/**
* | output |
* | --- |
* | "Your changes to this style aren't saved." |
*
* @param {Settings_Style_Leave_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_leave_body = /** @type {((inputs?: Settings_Style_Leave_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Leave_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_leave_body(inputs)
	if (locale === "cs") return __cs.settings_style_leave_body(inputs)
	return __en.settings_style_leave_body(inputs)
});
/**
* | output |
* | --- |
* | "Leave" |
*
* @param {Settings_Style_Leave_ConfirmInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_leave_confirm = /** @type {((inputs?: Settings_Style_Leave_ConfirmInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Leave_ConfirmInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_leave_confirm(inputs)
	if (locale === "cs") return __cs.settings_style_leave_confirm(inputs)
	return __en.settings_style_leave_confirm(inputs)
});
/**
* | output |
* | --- |
* | "Keep editing" |
*
* @param {Settings_Style_Leave_KeepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_leave_keep = /** @type {((inputs?: Settings_Style_Leave_KeepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Leave_KeepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_leave_keep(inputs)
	if (locale === "cs") return __cs.settings_style_leave_keep(inputs)
	return __en.settings_style_leave_keep(inputs)
});
/**
* | output |
* | --- |
* | "Leave without saving?" |
*
* @param {Settings_Style_Leave_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_leave_title = /** @type {((inputs?: Settings_Style_Leave_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Leave_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_leave_title(inputs)
	if (locale === "cs") return __cs.settings_style_leave_title(inputs)
	return __en.settings_style_leave_title(inputs)
});
/**
* | output |
* | --- |
* | "Logo" |
*
* @param {Settings_Style_LogoInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_logo = /** @type {((inputs?: Settings_Style_LogoInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_LogoInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_logo(inputs)
	if (locale === "cs") return __cs.settings_style_logo(inputs)
	return __en.settings_style_logo(inputs)
});
/**
* | output |
* | --- |
* | "This file is damaged. Try to export the logo again." |
*
* @param {Settings_Style_Logo_BrokenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_logo_broken = /** @type {((inputs?: Settings_Style_Logo_BrokenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Logo_BrokenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_logo_broken(inputs)
	if (locale === "cs") return __cs.settings_style_logo_broken(inputs)
	return __en.settings_style_logo_broken(inputs)
});
/**
* | output |
* | --- |
* | "The logo is fully transparent." |
*
* @param {Settings_Style_Logo_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_logo_empty = /** @type {((inputs?: Settings_Style_Logo_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Logo_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_logo_empty(inputs)
	if (locale === "cs") return __cs.settings_style_logo_empty(inputs)
	return __en.settings_style_logo_empty(inputs)
});
/**
* | output |
* | --- |
* | "PNG or WebP, up to 2 MB. One logo is enough. With both, it stays easy to see on every background." |
*
* @param {Settings_Style_Logo_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_logo_hint = /** @type {((inputs?: Settings_Style_Logo_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Logo_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_logo_hint(inputs)
	if (locale === "cs") return __cs.settings_style_logo_hint(inputs)
	return __en.settings_style_logo_hint(inputs)
});
/**
* | output |
* | --- |
* | "Too many logos were uploaded and not used. Try again tomorrow." |
*
* @param {Settings_Style_Logo_ManyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_logo_many = /** @type {((inputs?: Settings_Style_Logo_ManyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Logo_ManyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_logo_many(inputs)
	if (locale === "cs") return __cs.settings_style_logo_many(inputs)
	return __en.settings_style_logo_many(inputs)
});
/**
* | output |
* | --- |
* | "Add at least one logo." |
*
* @param {Settings_Style_Logo_MissingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_logo_missing = /** @type {((inputs?: Settings_Style_Logo_MissingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Logo_MissingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_logo_missing(inputs)
	if (locale === "cs") return __cs.settings_style_logo_missing(inputs)
	return __en.settings_style_logo_missing(inputs)
});
/**
* | output |
* | --- |
* | "The logo is too small or too narrow." |
*
* @param {Settings_Style_Logo_NarrowInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_logo_narrow = /** @type {((inputs?: Settings_Style_Logo_NarrowInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Logo_NarrowInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_logo_narrow(inputs)
	if (locale === "cs") return __cs.settings_style_logo_narrow(inputs)
	return __en.settings_style_logo_narrow(inputs)
});
/**
* | output |
* | --- |
* | "No logo" |
*
* @param {Settings_Style_Logo_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_logo_none = /** @type {((inputs?: Settings_Style_Logo_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Logo_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_logo_none(inputs)
	if (locale === "cs") return __cs.settings_style_logo_none(inputs)
	return __en.settings_style_logo_none(inputs)
});
/**
* | output |
* | --- |
* | "For dark backgrounds" |
*
* @param {Settings_Style_Logo_On_DarkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_logo_on_dark = /** @type {((inputs?: Settings_Style_Logo_On_DarkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Logo_On_DarkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_logo_on_dark(inputs)
	if (locale === "cs") return __cs.settings_style_logo_on_dark(inputs)
	return __en.settings_style_logo_on_dark(inputs)
});
/**
* | output |
* | --- |
* | "For light backgrounds" |
*
* @param {Settings_Style_Logo_On_LightInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_logo_on_light = /** @type {((inputs?: Settings_Style_Logo_On_LightInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Logo_On_LightInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_logo_on_light(inputs)
	if (locale === "cs") return __cs.settings_style_logo_on_light(inputs)
	return __en.settings_style_logo_on_light(inputs)
});
/**
* | output |
* | --- |
* | "The logo has more than 25 megapixels. Make it smaller." |
*
* @param {Settings_Style_Logo_PixelsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_logo_pixels = /** @type {((inputs?: Settings_Style_Logo_PixelsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Logo_PixelsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_logo_pixels(inputs)
	if (locale === "cs") return __cs.settings_style_logo_pixels(inputs)
	return __en.settings_style_logo_pixels(inputs)
});
/**
* | output |
* | --- |
* | "Remove" |
*
* @param {Settings_Style_Logo_RemoveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_logo_remove = /** @type {((inputs?: Settings_Style_Logo_RemoveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Logo_RemoveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_logo_remove(inputs)
	if (locale === "cs") return __cs.settings_style_logo_remove(inputs)
	return __en.settings_style_logo_remove(inputs)
});
/**
* | output |
* | --- |
* | "Replace" |
*
* @param {Settings_Style_Logo_ReplaceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_logo_replace = /** @type {((inputs?: Settings_Style_Logo_ReplaceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Logo_ReplaceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_logo_replace(inputs)
	if (locale === "cs") return __cs.settings_style_logo_replace(inputs)
	return __en.settings_style_logo_replace(inputs)
});
/**
* | output |
* | --- |
* | "The logo is larger than 2 MB." |
*
* @param {Settings_Style_Logo_SizeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_logo_size = /** @type {((inputs?: Settings_Style_Logo_SizeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Logo_SizeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_logo_size(inputs)
	if (locale === "cs") return __cs.settings_style_logo_size(inputs)
	return __en.settings_style_logo_size(inputs)
});
/**
* | output |
* | --- |
* | "A logo has to be a PNG or WebP image." |
*
* @param {Settings_Style_Logo_TypeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_logo_type = /** @type {((inputs?: Settings_Style_Logo_TypeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Logo_TypeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_logo_type(inputs)
	if (locale === "cs") return __cs.settings_style_logo_type(inputs)
	return __en.settings_style_logo_type(inputs)
});
/**
* | output |
* | --- |
* | "Upload" |
*
* @param {Settings_Style_Logo_UploadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_logo_upload = /** @type {((inputs?: Settings_Style_Logo_UploadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Logo_UploadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_logo_upload(inputs)
	if (locale === "cs") return __cs.settings_style_logo_upload(inputs)
	return __en.settings_style_logo_upload(inputs)
});
/**
* | output |
* | --- |
* | "Uploading…" |
*
* @param {Settings_Style_Logo_UploadingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_logo_uploading = /** @type {((inputs?: Settings_Style_Logo_UploadingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Logo_UploadingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_logo_uploading(inputs)
	if (locale === "cs") return __cs.settings_style_logo_uploading(inputs)
	return __en.settings_style_logo_uploading(inputs)
});
/**
* | output |
* | --- |
* | "Style" |
*
* @param {Settings_Style_OpenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_open = /** @type {((inputs?: Settings_Style_OpenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_OpenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_open(inputs)
	if (locale === "cs") return __cs.settings_style_open(inputs)
	return __en.settings_style_open(inputs)
});
/**
* | output |
* | --- |
* | "Style of brand {name}" |
*
* @param {Settings_Style_Open_OfInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_open_of = /** @type {((inputs: Settings_Style_Open_OfInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Open_OfInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_open_of(inputs)
	if (locale === "cs") return __cs.settings_style_open_of(inputs)
	return __en.settings_style_open_of(inputs)
});
/**
* | output |
* | --- |
* | "Preview" |
*
* @param {Settings_Style_PreviewInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_preview = /** @type {((inputs?: Settings_Style_PreviewInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_PreviewInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_preview(inputs)
	if (locale === "cs") return __cs.settings_style_preview(inputs)
	return __en.settings_style_preview(inputs)
});
/**
* | output |
* | --- |
* | "Example image in the brand's style" |
*
* @param {Settings_Style_Preview_AltInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_preview_alt = /** @type {((inputs?: Settings_Style_Preview_AltInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Preview_AltInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_preview_alt(inputs)
	if (locale === "cs") return __cs.settings_style_preview_alt(inputs)
	return __en.settings_style_preview_alt(inputs)
});
/**
* | output |
* | --- |
* | "Background" |
*
* @param {Settings_Style_Preview_BackgroundInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_preview_background = /** @type {((inputs?: Settings_Style_Preview_BackgroundInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Preview_BackgroundInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_preview_background(inputs)
	if (locale === "cs") return __cs.settings_style_preview_background(inputs)
	return __en.settings_style_preview_background(inputs)
});
/**
* | output |
* | --- |
* | "Automatic" |
*
* @param {Settings_Style_Preview_Background_AutoInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_preview_background_auto = /** @type {((inputs?: Settings_Style_Preview_Background_AutoInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Preview_Background_AutoInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_preview_background_auto(inputs)
	if (locale === "cs") return __cs.settings_style_preview_background_auto(inputs)
	return __en.settings_style_preview_background_auto(inputs)
});
/**
* | output |
* | --- |
* | "Text is hard to read on this background. Choose a lighter or a darker color." |
*
* @param {Settings_Style_Preview_ContrastInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_preview_contrast = /** @type {((inputs?: Settings_Style_Preview_ContrastInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Preview_ContrastInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_preview_contrast(inputs)
	if (locale === "cs") return __cs.settings_style_preview_contrast(inputs)
	return __en.settings_style_preview_contrast(inputs)
});
/**
* | output |
* | --- |
* | "The example image can't be shown right now." |
*
* @param {Settings_Style_Preview_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_preview_failed = /** @type {((inputs?: Settings_Style_Preview_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Preview_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_preview_failed(inputs)
	if (locale === "cs") return __cs.settings_style_preview_failed(inputs)
	return __en.settings_style_preview_failed(inputs)
});
/**
* | output |
* | --- |
* | "Fix the marked fields to see an example image." |
*
* @param {Settings_Style_Preview_FixInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_preview_fix = /** @type {((inputs?: Settings_Style_Preview_FixInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Preview_FixInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_preview_fix(inputs)
	if (locale === "cs") return __cs.settings_style_preview_fix(inputs)
	return __en.settings_style_preview_fix(inputs)
});
/**
* | output |
* | --- |
* | "Layout" |
*
* @param {Settings_Style_Preview_LayoutInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_preview_layout = /** @type {((inputs?: Settings_Style_Preview_LayoutInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Preview_LayoutInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_preview_layout(inputs)
	if (locale === "cs") return __cs.settings_style_preview_layout(inputs)
	return __en.settings_style_preview_layout(inputs)
});
/**
* | output |
* | --- |
* | "Upload a logo to see an example image." |
*
* @param {Settings_Style_Preview_No_LogoInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_preview_no_logo = /** @type {((inputs?: Settings_Style_Preview_No_LogoInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Preview_No_LogoInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_preview_no_logo(inputs)
	if (locale === "cs") return __cs.settings_style_preview_no_logo(inputs)
	return __en.settings_style_preview_no_logo(inputs)
});
/**
* | output |
* | --- |
* | "Load the saved style" |
*
* @param {Settings_Style_ReloadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_reload = /** @type {((inputs?: Settings_Style_ReloadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_ReloadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_reload(inputs)
	if (locale === "cs") return __cs.settings_style_reload(inputs)
	return __en.settings_style_reload(inputs)
});
/**
* | output |
* | --- |
* | "Sample text {number}" |
*
* @param {Settings_Style_SampleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_sample = /** @type {((inputs: Settings_Style_SampleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_SampleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_sample(inputs)
	if (locale === "cs") return __cs.settings_style_sample(inputs)
	return __en.settings_style_sample(inputs)
});
/**
* | output |
* | --- |
* | "Add a sample text" |
*
* @param {Settings_Style_Sample_AddInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_sample_add = /** @type {((inputs?: Settings_Style_Sample_AddInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Sample_AddInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_sample_add(inputs)
	if (locale === "cs") return __cs.settings_style_sample_add(inputs)
	return __en.settings_style_sample_add(inputs)
});
/**
* | output |
* | --- |
* | "Remove sample text {number}" |
*
* @param {Settings_Style_Sample_RemoveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_sample_remove = /** @type {((inputs: Settings_Style_Sample_RemoveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Sample_RemoveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_sample_remove(inputs)
	if (locale === "cs") return __cs.settings_style_sample_remove(inputs)
	return __en.settings_style_sample_remove(inputs)
});
/**
* | output |
* | --- |
* | "Sample texts" |
*
* @param {Settings_Style_SamplesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_samples = /** @type {((inputs?: Settings_Style_SamplesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_SamplesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_samples(inputs)
	if (locale === "cs") return __cs.settings_style_samples(inputs)
	return __en.settings_style_samples(inputs)
});
/**
* | output |
* | --- |
* | "Save style" |
*
* @param {Settings_Style_SaveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_save = /** @type {((inputs?: Settings_Style_SaveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_SaveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_save(inputs)
	if (locale === "cs") return __cs.settings_style_save(inputs)
	return __en.settings_style_save(inputs)
});
/**
* | output |
* | --- |
* | "Style saved" |
*
* @param {Settings_Style_SavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_saved = /** @type {((inputs?: Settings_Style_SavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_SavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_saved(inputs)
	if (locale === "cs") return __cs.settings_style_saved(inputs)
	return __en.settings_style_saved(inputs)
});
/**
* | output |
* | --- |
* | "Style of {name}" |
*
* @param {Settings_Style_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_title = /** @type {((inputs: Settings_Style_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_title(inputs)
	if (locale === "cs") return __cs.settings_style_title(inputs)
	return __en.settings_style_title(inputs)
});
/**
* | output |
* | --- |
* | "Tone" |
*
* @param {Settings_Style_ToneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_tone = /** @type {((inputs?: Settings_Style_ToneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_ToneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_tone(inputs)
	if (locale === "cs") return __cs.settings_style_tone(inputs)
	return __en.settings_style_tone(inputs)
});
/**
* | output |
* | --- |
* | "Words to avoid" |
*
* @param {Settings_Style_Tone_AvoidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_tone_avoid = /** @type {((inputs?: Settings_Style_Tone_AvoidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Tone_AvoidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_tone_avoid(inputs)
	if (locale === "cs") return __cs.settings_style_tone_avoid(inputs)
	return __en.settings_style_tone_avoid(inputs)
});
/**
* | output |
* | --- |
* | "How the brand writes" |
*
* @param {Settings_Style_Tone_DescriptionInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_tone_description = /** @type {((inputs?: Settings_Style_Tone_DescriptionInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Tone_DescriptionInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_tone_description(inputs)
	if (locale === "cs") return __cs.settings_style_tone_description(inputs)
	return __en.settings_style_tone_description(inputs)
});
/**
* | output |
* | --- |
* | "Agents you connect read this before they write for the brand." |
*
* @param {Settings_Style_Tone_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_tone_hint = /** @type {((inputs?: Settings_Style_Tone_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Tone_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_tone_hint(inputs)
	if (locale === "cs") return __cs.settings_style_tone_hint(inputs)
	return __en.settings_style_tone_hint(inputs)
});
/**
* | output |
* | --- |
* | "Words to use" |
*
* @param {Settings_Style_Tone_UseInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_tone_use = /** @type {((inputs?: Settings_Style_Tone_UseInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Tone_UseInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_tone_use(inputs)
	if (locale === "cs") return __cs.settings_style_tone_use(inputs)
	return __en.settings_style_tone_use(inputs)
});
/**
* | output |
* | --- |
* | "This brand doesn't exist." |
*
* @param {Settings_Style_UnknownInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_unknown = /** @type {((inputs?: Settings_Style_UnknownInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_UnknownInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_unknown(inputs)
	if (locale === "cs") return __cs.settings_style_unknown(inputs)
	return __en.settings_style_unknown(inputs)
});
/**
* | output |
* | --- |
* | "Text is hard to read on these colors, so images don't use them as a background: {colors}." |
*
* @param {Settings_Style_UnreadableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_unreadable = /** @type {((inputs: Settings_Style_UnreadableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_UnreadableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_unreadable(inputs)
	if (locale === "cs") return __cs.settings_style_unreadable(inputs)
	return __en.settings_style_unreadable(inputs)
});
/**
* | output |
* | --- |
* | "Separate them with commas." |
*
* @param {Settings_Style_Words_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_words_hint = /** @type {((inputs?: Settings_Style_Words_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Words_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_words_hint(inputs)
	if (locale === "cs") return __cs.settings_style_words_hint(inputs)
	return __en.settings_style_words_hint(inputs)
});
/**
* | output |
* | --- |
* | "Up to {words} words or phrases, each up to {characters} characters long." |
*
* @param {Settings_Style_Words_LimitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_style_words_limit = /** @type {((inputs: Settings_Style_Words_LimitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Style_Words_LimitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_style_words_limit(inputs)
	if (locale === "cs") return __cs.settings_style_words_limit(inputs)
	return __en.settings_style_words_limit(inputs)
});
/**
* | output |
* | --- |
* | "System" |
*
* @param {Settings_System_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_system_title = /** @type {((inputs?: Settings_System_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_System_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_system_title(inputs)
	if (locale === "cs") return __cs.settings_system_title(inputs)
	return __en.settings_system_title(inputs)
});
/**
* | color | output |
* | --- | --- |
* | "slate" | "Slate" |
* | "red" | "Red" |
* | "orange" | "Orange" |
* | "amber" | "Amber" |
* | "green" | "Green" |
* | "teal" | "Teal" |
* | "blue" | "Blue" |
* | "violet" | "Violet" |
* | * | "Color" |
*
* @param {Settings_Tag_ColorInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_tag_color = /** @type {((inputs: Settings_Tag_ColorInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Tag_ColorInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_tag_color(inputs)
	if (locale === "cs") return __cs.settings_tag_color(inputs)
	return __en.settings_tag_color(inputs)
});
/**
* | output |
* | --- |
* | "Color of tag {name}" |
*
* @param {Settings_Tag_Color_OfInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_tag_color_of = /** @type {((inputs: Settings_Tag_Color_OfInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Tag_Color_OfInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_tag_color_of(inputs)
	if (locale === "cs") return __cs.settings_tag_color_of(inputs)
	return __en.settings_tag_color_of(inputs)
});
/**
* | output |
* | --- |
* | "Delete tag {name}" |
*
* @param {Settings_Tag_DeleteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_tag_delete = /** @type {((inputs: Settings_Tag_DeleteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Tag_DeleteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_tag_delete(inputs)
	if (locale === "cs") return __cs.settings_tag_delete(inputs)
	return __en.settings_tag_delete(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "It will be removed from {count} post." |
* | * | "It will be removed from {count} posts." |
*
* @param {Settings_Tag_Delete_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_tag_delete_body = /** @type {((inputs: Settings_Tag_Delete_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Tag_Delete_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_tag_delete_body(inputs)
	if (locale === "cs") return __cs.settings_tag_delete_body(inputs)
	return __en.settings_tag_delete_body(inputs)
});
/**
* | output |
* | --- |
* | "Delete tag" |
*
* @param {Settings_Tag_Delete_ConfirmInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_tag_delete_confirm = /** @type {((inputs?: Settings_Tag_Delete_ConfirmInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Tag_Delete_ConfirmInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_tag_delete_confirm(inputs)
	if (locale === "cs") return __cs.settings_tag_delete_confirm(inputs)
	return __en.settings_tag_delete_confirm(inputs)
});
/**
* | output |
* | --- |
* | "Delete tag “{name}”?" |
*
* @param {Settings_Tag_Delete_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_tag_delete_title = /** @type {((inputs: Settings_Tag_Delete_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Tag_Delete_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_tag_delete_title(inputs)
	if (locale === "cs") return __cs.settings_tag_delete_title(inputs)
	return __en.settings_tag_delete_title(inputs)
});
/**
* | output |
* | --- |
* | "Tag deleted" |
*
* @param {Settings_Tag_DeletedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_tag_deleted = /** @type {((inputs?: Settings_Tag_DeletedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Tag_DeletedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_tag_deleted(inputs)
	if (locale === "cs") return __cs.settings_tag_deleted(inputs)
	return __en.settings_tag_deleted(inputs)
});
/**
* | output |
* | --- |
* | "Keep tag" |
*
* @param {Settings_Tag_KeepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_tag_keep = /** @type {((inputs?: Settings_Tag_KeepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Tag_KeepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_tag_keep(inputs)
	if (locale === "cs") return __cs.settings_tag_keep(inputs)
	return __en.settings_tag_keep(inputs)
});
/**
* | output |
* | --- |
* | "Name of tag {name}" |
*
* @param {Settings_Tag_NameInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_tag_name = /** @type {((inputs: Settings_Tag_NameInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Tag_NameInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_tag_name(inputs)
	if (locale === "cs") return __cs.settings_tag_name(inputs)
	return __en.settings_tag_name(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} post" |
* | * | "{count} posts" |
*
* @param {Settings_Tag_PostsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_tag_posts = /** @type {((inputs: Settings_Tag_PostsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Tag_PostsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_tag_posts(inputs)
	if (locale === "cs") return __cs.settings_tag_posts(inputs)
	return __en.settings_tag_posts(inputs)
});
/**
* | output |
* | --- |
* | "Tag saved" |
*
* @param {Settings_Tag_SavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_tag_saved = /** @type {((inputs?: Settings_Tag_SavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Tag_SavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_tag_saved(inputs)
	if (locale === "cs") return __cs.settings_tag_saved(inputs)
	return __en.settings_tag_saved(inputs)
});
/**
* | output |
* | --- |
* | "No tags yet. Add one in the composer or on a post." |
*
* @param {Settings_Tags_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_tags_empty = /** @type {((inputs?: Settings_Tags_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Tags_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_tags_empty(inputs)
	if (locale === "cs") return __cs.settings_tags_empty(inputs)
	return __en.settings_tags_empty(inputs)
});
/**
* | output |
* | --- |
* | "Internal labels for finding and grouping posts. They are never published." |
*
* @param {Settings_Tags_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_tags_intro = /** @type {((inputs?: Settings_Tags_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Tags_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_tags_intro(inputs)
	if (locale === "cs") return __cs.settings_tags_intro(inputs)
	return __en.settings_tags_intro(inputs)
});
/**
* | output |
* | --- |
* | "Tags" |
*
* @param {Settings_Tags_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_tags_title = /** @type {((inputs?: Settings_Tags_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Tags_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_tags_title(inputs)
	if (locale === "cs") return __cs.settings_tags_title(inputs)
	return __en.settings_tags_title(inputs)
});
/**
* | output |
* | --- |
* | "Theme" |
*
* @param {Settings_ThemeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_theme = /** @type {((inputs?: Settings_ThemeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_ThemeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_theme(inputs)
	if (locale === "cs") return __cs.settings_theme(inputs)
	return __en.settings_theme(inputs)
});
/**
* | output |
* | --- |
* | "Allowed shift after approval (minutes)" |
*
* @param {Settings_ToleranceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_tolerance = /** @type {((inputs?: Settings_ToleranceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_ToleranceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_tolerance(inputs)
	if (locale === "cs") return __cs.settings_tolerance(inputs)
	return __en.settings_tolerance(inputs)
});
/**
* | output |
* | --- |
* | "Webhooks" |
*
* @param {Settings_Webhooks_NavInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_webhooks_nav = /** @type {((inputs?: Settings_Webhooks_NavInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Webhooks_NavInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_webhooks_nav(inputs)
	if (locale === "cs") return __cs.settings_webhooks_nav(inputs)
	return __en.settings_webhooks_nav(inputs)
});
/**
* | output |
* | --- |
* | "New {provider} channels connect through this app, and {provider} bills your developer account." |
*
* @param {Settings_Workspace_Apps_Active_NoteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_active_note = /** @type {((inputs: Settings_Workspace_Apps_Active_NoteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Active_NoteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_active_note(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_active_note(inputs)
	return __en.settings_workspace_apps_active_note(inputs)
});
/**
* | output |
* | --- |
* | "Bot" |
*
* @param {Settings_Workspace_Apps_BotInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_bot = /** @type {((inputs?: Settings_Workspace_Apps_BotInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_BotInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_bot(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_bot(inputs)
	return __en.settings_workspace_apps_bot(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut posts to your {provider} channels as this bot." |
*
* @param {Settings_Workspace_Apps_Bot_Active_NoteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_bot_active_note = /** @type {((inputs: Settings_Workspace_Apps_Bot_Active_NoteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Bot_Active_NoteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_bot_active_note(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_bot_active_note(inputs)
	return __en.settings_workspace_apps_bot_active_note(inputs)
});
/**
* | output |
* | --- |
* | "This token belongs to another bot. Your channels made the current bot their admin, so disable this app first if you want to switch bots." |
*
* @param {Settings_Workspace_Apps_Bot_ChangedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_bot_changed = /** @type {((inputs?: Settings_Workspace_Apps_Bot_ChangedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Bot_ChangedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_bot_changed(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_bot_changed(inputs)
	return __en.settings_workspace_apps_bot_changed(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut posts to {provider} channels through your workspace's own bot. Posts appear under the bot's name and picture." |
*
* @param {Settings_Workspace_Apps_Bot_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_bot_intro = /** @type {((inputs: Settings_Workspace_Apps_Bot_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Bot_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_bot_intro(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_bot_intro(inputs)
	return __en.settings_workspace_apps_bot_intro(inputs)
});
/**
* | output |
* | --- |
* | "{provider} refused this bot's token. Posting to its channels fails until you paste a new token from @BotFather here." |
*
* @param {Settings_Workspace_Apps_Bot_MisconfiguredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_bot_misconfigured = /** @type {((inputs: Settings_Workspace_Apps_Bot_MisconfiguredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Bot_MisconfiguredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_bot_misconfigured(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_bot_misconfigured(inputs)
	return __en.settings_workspace_apps_bot_misconfigured(inputs)
});
/**
* | output |
* | --- |
* | "Save bot" |
*
* @param {Settings_Workspace_Apps_Bot_SaveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_bot_save = /** @type {((inputs?: Settings_Workspace_Apps_Bot_SaveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Bot_SaveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_bot_save(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_bot_save(inputs)
	return __en.settings_workspace_apps_bot_save(inputs)
});
/**
* | output |
* | --- |
* | "Bot saved" |
*
* @param {Settings_Workspace_Apps_Bot_SavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_bot_saved = /** @type {((inputs?: Settings_Workspace_Apps_Bot_SavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Bot_SavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_bot_saved(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_bot_saved(inputs)
	return __en.settings_workspace_apps_bot_saved(inputs)
});
/**
* | output |
* | --- |
* | "Add the bot to each channel as an administrator with the right to post messages." |
*
* @param {Settings_Workspace_Apps_Bot_Step_AdminInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_bot_step_admin = /** @type {((inputs?: Settings_Workspace_Apps_Bot_Step_AdminInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Bot_Step_AdminInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_bot_step_admin(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_bot_step_admin(inputs)
	return __en.settings_workspace_apps_bot_step_admin(inputs)
});
/**
* | output |
* | --- |
* | "Then add each channel under Channels." |
*
* @param {Settings_Workspace_Apps_Bot_Step_ChannelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_bot_step_channel = /** @type {((inputs?: Settings_Workspace_Apps_Bot_Step_ChannelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Bot_Step_ChannelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_bot_step_channel(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_bot_step_channel(inputs)
	return __en.settings_workspace_apps_bot_step_channel(inputs)
});
/**
* | output |
* | --- |
* | "In {provider}, open @BotFather, send /newbot and follow the steps." |
*
* @param {Settings_Workspace_Apps_Bot_Step_CreateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_bot_step_create = /** @type {((inputs: Settings_Workspace_Apps_Bot_Step_CreateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Bot_Step_CreateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_bot_step_create(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_bot_step_create(inputs)
	return __en.settings_workspace_apps_bot_step_create(inputs)
});
/**
* | output |
* | --- |
* | "Copy the token that @BotFather sends you and paste it below." |
*
* @param {Settings_Workspace_Apps_Bot_Step_TokenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_bot_step_token = /** @type {((inputs?: Settings_Workspace_Apps_Bot_Step_TokenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Bot_Step_TokenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_bot_step_token(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_bot_step_token(inputs)
	return __en.settings_workspace_apps_bot_step_token(inputs)
});
/**
* | output |
* | --- |
* | "This bot is already registered on this server." |
*
* @param {Settings_Workspace_Apps_Bot_TakenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_bot_taken = /** @type {((inputs?: Settings_Workspace_Apps_Bot_TakenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Bot_TakenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_bot_taken(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_bot_taken(inputs)
	return __en.settings_workspace_apps_bot_taken(inputs)
});
/**
* | output |
* | --- |
* | "Bot token" |
*
* @param {Settings_Workspace_Apps_Bot_TokenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_bot_token = /** @type {((inputs?: Settings_Workspace_Apps_Bot_TokenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Bot_TokenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_bot_token(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_bot_token(inputs)
	return __en.settings_workspace_apps_bot_token(inputs)
});
/**
* | output |
* | --- |
* | "Telegram didn't accept this token. Copy it from @BotFather again." |
*
* @param {Settings_Workspace_Apps_Bot_Token_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_bot_token_invalid = /** @type {((inputs?: Settings_Workspace_Apps_Bot_Token_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Bot_Token_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_bot_token_invalid(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_bot_token_invalid(inputs)
	return __en.settings_workspace_apps_bot_token_invalid(inputs)
});
/**
* | output |
* | --- |
* | "Callback URL" |
*
* @param {Settings_Workspace_Apps_CallbackInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_callback = /** @type {((inputs?: Settings_Workspace_Apps_CallbackInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_CallbackInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_callback(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_callback(inputs)
	return __en.settings_workspace_apps_callback(inputs)
});
/**
* | output |
* | --- |
* | "Add this callback URL to your app in the {provider} developer portal." |
*
* @param {Settings_Workspace_Apps_Callback_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_callback_hint = /** @type {((inputs: Settings_Workspace_Apps_Callback_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Callback_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_callback_hint(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_callback_hint(inputs)
	return __en.settings_workspace_apps_callback_hint(inputs)
});
/**
* | output |
* | --- |
* | "Cancel" |
*
* @param {Settings_Workspace_Apps_CancelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_cancel = /** @type {((inputs?: Settings_Workspace_Apps_CancelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_CancelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_cancel(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_cancel(inputs)
	return __en.settings_workspace_apps_cancel(inputs)
});
/**
* | output |
* | --- |
* | "Client ID" |
*
* @param {Settings_Workspace_Apps_Client_IdInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_client_id = /** @type {((inputs?: Settings_Workspace_Apps_Client_IdInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Client_IdInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_client_id(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_client_id(inputs)
	return __en.settings_workspace_apps_client_id(inputs)
});
/**
* | output |
* | --- |
* | "This client ID doesn't match the network's format. Copy it from the developer portal again." |
*
* @param {Settings_Workspace_Apps_Client_Id_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_client_id_invalid = /** @type {((inputs?: Settings_Workspace_Apps_Client_Id_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Client_Id_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_client_id_invalid(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_client_id_invalid(inputs)
	return __en.settings_workspace_apps_client_id_invalid(inputs)
});
/**
* | output |
* | --- |
* | "This client ID is already registered on this server." |
*
* @param {Settings_Workspace_Apps_Client_Id_TakenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_client_id_taken = /** @type {((inputs?: Settings_Workspace_Apps_Client_Id_TakenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Client_Id_TakenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_client_id_taken(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_client_id_taken(inputs)
	return __en.settings_workspace_apps_client_id_taken(inputs)
});
/**
* | output |
* | --- |
* | "Client secret" |
*
* @param {Settings_Workspace_Apps_Client_SecretInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_client_secret = /** @type {((inputs?: Settings_Workspace_Apps_Client_SecretInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Client_SecretInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_client_secret(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_client_secret(inputs)
	return __en.settings_workspace_apps_client_secret(inputs)
});
/**
* | output |
* | --- |
* | "Paste the secret exactly as the developer portal shows it, without spaces or special characters." |
*
* @param {Settings_Workspace_Apps_Client_Secret_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_client_secret_invalid = /** @type {((inputs?: Settings_Workspace_Apps_Client_Secret_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Client_Secret_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_client_secret_invalid(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_client_secret_invalid(inputs)
	return __en.settings_workspace_apps_client_secret_invalid(inputs)
});
/**
* | output |
* | --- |
* | "Disable app" |
*
* @param {Settings_Workspace_Apps_DisableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_disable = /** @type {((inputs?: Settings_Workspace_Apps_DisableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_DisableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_disable(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_disable(inputs)
	return __en.settings_workspace_apps_disable(inputs)
});
/**
* | output |
* | --- |
* | "Channels connected through this app stop publishing until you reconnect them. New {provider} connects then use this server's app, if it has one." |
*
* @param {Settings_Workspace_Apps_Disable_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_disable_body = /** @type {((inputs: Settings_Workspace_Apps_Disable_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Disable_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_disable_body(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_disable_body(inputs)
	return __en.settings_workspace_apps_disable_body(inputs)
});
/**
* | output |
* | --- |
* | "Disable this app?" |
*
* @param {Settings_Workspace_Apps_Disable_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_disable_title = /** @type {((inputs?: Settings_Workspace_Apps_Disable_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Disable_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_disable_title(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_disable_title(inputs)
	return __en.settings_workspace_apps_disable_title(inputs)
});
/**
* | output |
* | --- |
* | "App disabled" |
*
* @param {Settings_Workspace_Apps_DisabledInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_disabled = /** @type {((inputs?: Settings_Workspace_Apps_DisabledInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_DisabledInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_disabled(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_disabled(inputs)
	return __en.settings_workspace_apps_disabled(inputs)
});
/**
* | output |
* | --- |
* | "Your workspace already has an app for this network. Reload the page to see it." |
*
* @param {Settings_Workspace_Apps_ExistsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_exists = /** @type {((inputs?: Settings_Workspace_Apps_ExistsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_ExistsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_exists(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_exists(inputs)
	return __en.settings_workspace_apps_exists(inputs)
});
/**
* | output |
* | --- |
* | "Right now, new {provider} channels connect through this server's app, if it has one. The server's operator pays {provider} for them, and your workspace pays ..." |
*
* @param {Settings_Workspace_Apps_InstanceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_instance = /** @type {((inputs: Settings_Workspace_Apps_InstanceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_InstanceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_instance(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_instance(inputs)
	return __en.settings_workspace_apps_instance(inputs)
});
/**
* | output |
* | --- |
* | "Some networks bill the owner of the developer app for every post and read. Register your workspace's own app, and the network bills your developer account in..." |
*
* @param {Settings_Workspace_Apps_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_intro = /** @type {((inputs?: Settings_Workspace_Apps_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_intro(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_intro(inputs)
	return __en.settings_workspace_apps_intro(inputs)
});
/**
* | output |
* | --- |
* | "Keep app" |
*
* @param {Settings_Workspace_Apps_KeepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_keep = /** @type {((inputs?: Settings_Workspace_Apps_KeepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_KeepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_keep(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_keep(inputs)
	return __en.settings_workspace_apps_keep(inputs)
});
/**
* | output |
* | --- |
* | "{provider} refused this app's credentials. Connecting {provider} channels fails until you replace the client secret here or fix the app's settings in the {pr..." |
*
* @param {Settings_Workspace_Apps_MisconfiguredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_misconfigured = /** @type {((inputs: Settings_Workspace_Apps_MisconfiguredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_MisconfiguredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_misconfigured(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_misconfigured(inputs)
	return __en.settings_workspace_apps_misconfigured(inputs)
});
/**
* | output |
* | --- |
* | "Own apps" |
*
* @param {Settings_Workspace_Apps_NavInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_nav = /** @type {((inputs?: Settings_Workspace_Apps_NavInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_NavInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_nav(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_nav(inputs)
	return __en.settings_workspace_apps_nav(inputs)
});
/**
* | output |
* | --- |
* | "New client secret" |
*
* @param {Settings_Workspace_Apps_New_SecretInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_new_secret = /** @type {((inputs?: Settings_Workspace_Apps_New_SecretInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_New_SecretInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_new_secret(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_new_secret(inputs)
	return __en.settings_workspace_apps_new_secret(inputs)
});
/**
* | output |
* | --- |
* | "New bot token" |
*
* @param {Settings_Workspace_Apps_New_TokenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_new_token = /** @type {((inputs?: Settings_Workspace_Apps_New_TokenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_New_TokenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_new_token(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_new_token(inputs)
	return __en.settings_workspace_apps_new_token(inputs)
});
/**
* | output |
* | --- |
* | "No network on this server takes a workspace's own app." |
*
* @param {Settings_Workspace_Apps_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_none = /** @type {((inputs?: Settings_Workspace_Apps_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_none(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_none(inputs)
	return __en.settings_workspace_apps_none(inputs)
});
/**
* | output |
* | --- |
* | "This network doesn't take a workspace's own app on this server." |
*
* @param {Settings_Workspace_Apps_Not_SupportedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_not_supported = /** @type {((inputs?: Settings_Workspace_Apps_Not_SupportedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Not_SupportedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_not_supported(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_not_supported(inputs)
	return __en.settings_workspace_apps_not_supported(inputs)
});
/**
* | output |
* | --- |
* | "With your own app, your workspace pays {provider} directly for what it uses." |
*
* @param {Settings_Workspace_Apps_Own_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_own_hint = /** @type {((inputs: Settings_Workspace_Apps_Own_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Own_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_own_hint(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_own_hint(inputs)
	return __en.settings_workspace_apps_own_hint(inputs)
});
/**
* | output |
* | --- |
* | "Register app" |
*
* @param {Settings_Workspace_Apps_RegisterInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_register = /** @type {((inputs?: Settings_Workspace_Apps_RegisterInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_RegisterInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_register(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_register(inputs)
	return __en.settings_workspace_apps_register(inputs)
});
/**
* | output |
* | --- |
* | "App registered" |
*
* @param {Settings_Workspace_Apps_RegisteredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_registered = /** @type {((inputs?: Settings_Workspace_Apps_RegisteredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_RegisteredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_registered(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_registered(inputs)
	return __en.settings_workspace_apps_registered(inputs)
});
/**
* | output |
* | --- |
* | "Replace secret" |
*
* @param {Settings_Workspace_Apps_ReplaceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_replace = /** @type {((inputs?: Settings_Workspace_Apps_ReplaceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_ReplaceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_replace(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_replace(inputs)
	return __en.settings_workspace_apps_replace(inputs)
});
/**
* | output |
* | --- |
* | "Replace token" |
*
* @param {Settings_Workspace_Apps_Replace_TokenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_replace_token = /** @type {((inputs?: Settings_Workspace_Apps_Replace_TokenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Replace_TokenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_replace_token(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_replace_token(inputs)
	return __en.settings_workspace_apps_replace_token(inputs)
});
/**
* | output |
* | --- |
* | "Save secret" |
*
* @param {Settings_Workspace_Apps_Save_SecretInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_save_secret = /** @type {((inputs?: Settings_Workspace_Apps_Save_SecretInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Save_SecretInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_save_secret(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_save_secret(inputs)
	return __en.settings_workspace_apps_save_secret(inputs)
});
/**
* | output |
* | --- |
* | "Client secret replaced" |
*
* @param {Settings_Workspace_Apps_Secret_ReplacedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_secret_replaced = /** @type {((inputs?: Settings_Workspace_Apps_Secret_ReplacedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Secret_ReplacedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_secret_replaced(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_secret_replaced(inputs)
	return __en.settings_workspace_apps_secret_replaced(inputs)
});
/**
* | output |
* | --- |
* | "Status" |
*
* @param {Settings_Workspace_Apps_StatusInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_status = /** @type {((inputs?: Settings_Workspace_Apps_StatusInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_StatusInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_status(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_status(inputs)
	return __en.settings_workspace_apps_status(inputs)
});
/**
* | output |
* | --- |
* | "Active" |
*
* @param {Settings_Workspace_Apps_Status_ActiveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_status_active = /** @type {((inputs?: Settings_Workspace_Apps_Status_ActiveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Status_ActiveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_status_active(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_status_active(inputs)
	return __en.settings_workspace_apps_status_active(inputs)
});
/**
* | output |
* | --- |
* | "Needs attention" |
*
* @param {Settings_Workspace_Apps_Status_MisconfiguredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_status_misconfigured = /** @type {((inputs?: Settings_Workspace_Apps_Status_MisconfiguredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_Status_MisconfiguredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_status_misconfigured(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_status_misconfigured(inputs)
	return __en.settings_workspace_apps_status_misconfigured(inputs)
});
/**
* | output |
* | --- |
* | "Your own network apps" |
*
* @param {Settings_Workspace_Apps_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_apps_title = /** @type {((inputs?: Settings_Workspace_Apps_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Apps_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_apps_title(inputs)
	if (locale === "cs") return __cs.settings_workspace_apps_title(inputs)
	return __en.settings_workspace_apps_title(inputs)
});
/**
* | output |
* | --- |
* | "Asked for on {when} by someone who is no longer a member" |
*
* @param {Settings_Workspace_Data_AskedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_asked = /** @type {((inputs: Settings_Workspace_Data_AskedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_AskedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_asked(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_asked(inputs)
	return __en.settings_workspace_data_asked(inputs)
});
/**
* | output |
* | --- |
* | "Asked for by {who} on {when}" |
*
* @param {Settings_Workspace_Data_Asked_ByInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_asked_by = /** @type {((inputs: Settings_Workspace_Data_Asked_ByInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_Asked_ByInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_asked_by(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_asked_by(inputs)
	return __en.settings_workspace_data_asked_by(inputs)
});
/**
* | output |
* | --- |
* | "Being made" |
*
* @param {Settings_Workspace_Data_Being_MadeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_being_made = /** @type {((inputs?: Settings_Workspace_Data_Being_MadeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_Being_MadeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_being_made(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_being_made(inputs)
	return __en.settings_workspace_data_being_made(inputs)
});
/**
* | output |
* | --- |
* | "An export is already being made." |
*
* @param {Settings_Workspace_Data_ConflictInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_conflict = /** @type {((inputs?: Settings_Workspace_Data_ConflictInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_ConflictInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_conflict(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_conflict(inputs)
	return __en.settings_workspace_data_conflict(inputs)
});
/**
* | output |
* | --- |
* | "An export is one zip file with the posts, channels, approvals, comments, statistics and audit log of this workspace, and its media files. It holds no passwor..." |
*
* @param {Settings_Workspace_Data_ContentsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_contents = /** @type {((inputs?: Settings_Workspace_Data_ContentsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_ContentsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_contents(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_contents(inputs)
	return __en.settings_workspace_data_contents(inputs)
});
/**
* | output |
* | --- |
* | "Delete now" |
*
* @param {Settings_Workspace_Data_DeleteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_delete = /** @type {((inputs?: Settings_Workspace_Data_DeleteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_DeleteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_delete(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_delete(inputs)
	return __en.settings_workspace_data_delete(inputs)
});
/**
* | output |
* | --- |
* | "The file is gone at once. You can make a new export at any time." |
*
* @param {Settings_Workspace_Data_Delete_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_delete_body = /** @type {((inputs?: Settings_Workspace_Data_Delete_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_Delete_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_delete_body(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_delete_body(inputs)
	return __en.settings_workspace_data_delete_body(inputs)
});
/**
* | output |
* | --- |
* | "Delete this export?" |
*
* @param {Settings_Workspace_Data_Delete_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_delete_title = /** @type {((inputs?: Settings_Workspace_Data_Delete_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_Delete_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_delete_title(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_delete_title(inputs)
	return __en.settings_workspace_data_delete_title(inputs)
});
/**
* | output |
* | --- |
* | "The export is deleted" |
*
* @param {Settings_Workspace_Data_DeletedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_deleted = /** @type {((inputs?: Settings_Workspace_Data_DeletedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_DeletedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_deleted(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_deleted(inputs)
	return __en.settings_workspace_data_deleted(inputs)
});
/**
* | output |
* | --- |
* | "Download" |
*
* @param {Settings_Workspace_Data_DownloadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_download = /** @type {((inputs?: Settings_Workspace_Data_DownloadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_DownloadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_download(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_download(inputs)
	return __en.settings_workspace_data_download(inputs)
});
/**
* | output |
* | --- |
* | "Expired" |
*
* @param {Settings_Workspace_Data_ExpiredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_expired = /** @type {((inputs?: Settings_Workspace_Data_ExpiredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_ExpiredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_expired(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_expired(inputs)
	return __en.settings_workspace_data_expired(inputs)
});
/**
* | output |
* | --- |
* | "Export" |
*
* @param {Settings_Workspace_Data_ExportInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_export = /** @type {((inputs?: Settings_Workspace_Data_ExportInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_ExportInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_export(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_export(inputs)
	return __en.settings_workspace_data_export(inputs)
});
/**
* | output |
* | --- |
* | "Failed" |
*
* @param {Settings_Workspace_Data_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_failed = /** @type {((inputs?: Settings_Workspace_Data_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_failed(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_failed(inputs)
	return __en.settings_workspace_data_failed(inputs)
});
/**
* | output |
* | --- |
* | "Something went wrong while it was being made." |
*
* @param {Settings_Workspace_Data_Failed_InternalInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_failed_internal = /** @type {((inputs?: Settings_Workspace_Data_Failed_InternalInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_Failed_InternalInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_failed_internal(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_failed_internal(inputs)
	return __en.settings_workspace_data_failed_internal(inputs)
});
/**
* | output |
* | --- |
* | "The server has too little space for it. Whoever runs the server has to free some first." |
*
* @param {Settings_Workspace_Data_Failed_No_SpaceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_failed_no_space = /** @type {((inputs?: Settings_Workspace_Data_Failed_No_SpaceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_Failed_No_SpaceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_failed_no_space(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_failed_no_space(inputs)
	return __en.settings_workspace_data_failed_no_space(inputs)
});
/**
* | output |
* | --- |
* | "It took too long." |
*
* @param {Settings_Workspace_Data_Failed_Timed_OutInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_failed_timed_out = /** @type {((inputs?: Settings_Workspace_Data_Failed_Timed_OutInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_Failed_Timed_OutInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_failed_timed_out(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_failed_timed_out(inputs)
	return __en.settings_workspace_data_failed_timed_out(inputs)
});
/**
* | output |
* | --- |
* | "This export is not available any more." |
*
* @param {Settings_Workspace_Data_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_gone = /** @type {((inputs?: Settings_Workspace_Data_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_gone(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_gone(inputs)
	return __en.settings_workspace_data_gone(inputs)
});
/**
* | output |
* | --- |
* | "Take a copy of everything in this workspace." |
*
* @param {Settings_Workspace_Data_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_intro = /** @type {((inputs?: Settings_Workspace_Data_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_intro(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_intro(inputs)
	return __en.settings_workspace_data_intro(inputs)
});
/**
* | output |
* | --- |
* | "Keep" |
*
* @param {Settings_Workspace_Data_KeepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_keep = /** @type {((inputs?: Settings_Workspace_Data_KeepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_KeepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_keep(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_keep(inputs)
	return __en.settings_workspace_data_keep(inputs)
});
/**
* | output |
* | --- |
* | "Exports of the last 30 days" |
*
* @param {Settings_Workspace_Data_ListInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_list = /** @type {((inputs?: Settings_Workspace_Data_ListInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_ListInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_list(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_list(inputs)
	return __en.settings_workspace_data_list(inputs)
});
/**
* | output |
* | --- |
* | "Make an export" |
*
* @param {Settings_Workspace_Data_MakeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_make = /** @type {((inputs?: Settings_Workspace_Data_MakeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_MakeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_make(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_make(inputs)
	return __en.settings_workspace_data_make(inputs)
});
/**
* | output |
* | --- |
* | "Only owners can make and download exports." |
*
* @param {Settings_Workspace_Data_Owners_OnlyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_owners_only = /** @type {((inputs?: Settings_Workspace_Data_Owners_OnlyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_Owners_OnlyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_owners_only(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_owners_only(inputs)
	return __en.settings_workspace_data_owners_only(inputs)
});
/**
* | output |
* | --- |
* | "An export holds everything in the workspace, so it needs your password." |
*
* @param {Settings_Workspace_Data_PasswordInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_password = /** @type {((inputs?: Settings_Workspace_Data_PasswordInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_PasswordInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_password(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_password(inputs)
	return __en.settings_workspace_data_password(inputs)
});
/**
* | output |
* | --- |
* | "It does hold personal data, such as the names and email addresses of members and reviewers. Keep it somewhere safe." |
*
* @param {Settings_Workspace_Data_PersonalInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_personal = /** @type {((inputs?: Settings_Workspace_Data_PersonalInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_PersonalInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_personal(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_personal(inputs)
	return __en.settings_workspace_data_personal(inputs)
});
/**
* | output |
* | --- |
* | "Ready" |
*
* @param {Settings_Workspace_Data_ReadyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_ready = /** @type {((inputs?: Settings_Workspace_Data_ReadyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_ReadyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_ready(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_ready(inputs)
	return __en.settings_workspace_data_ready(inputs)
});
/**
* | output |
* | --- |
* | "Try again" |
*
* @param {Settings_Workspace_Data_RetryInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_retry = /** @type {((inputs?: Settings_Workspace_Data_RetryInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_RetryInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_retry(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_retry(inputs)
	return __en.settings_workspace_data_retry(inputs)
});
/**
* | output |
* | --- |
* | "When it is ready, every owner gets an email, if this server can send email. The file is deleted after 3 days, or when a newer export is ready." |
*
* @param {Settings_Workspace_Data_RulesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_rules = /** @type {((inputs?: Settings_Workspace_Data_RulesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_RulesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_rules(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_rules(inputs)
	return __en.settings_workspace_data_rules(inputs)
});
/**
* | output |
* | --- |
* | "The export is being made" |
*
* @param {Settings_Workspace_Data_StartedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_started = /** @type {((inputs?: Settings_Workspace_Data_StartedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_StartedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_started(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_started(inputs)
	return __en.settings_workspace_data_started(inputs)
});
/**
* | output |
* | --- |
* | "Workspace data" |
*
* @param {Settings_Workspace_Data_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_title = /** @type {((inputs?: Settings_Workspace_Data_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_title(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_title(inputs)
	return __en.settings_workspace_data_title(inputs)
});
/**
* | output |
* | --- |
* | "This workspace has made too many exports today. Try again tomorrow." |
*
* @param {Settings_Workspace_Data_Too_ManyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_too_many = /** @type {((inputs?: Settings_Workspace_Data_Too_ManyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_Too_ManyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_too_many(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_too_many(inputs)
	return __en.settings_workspace_data_too_many(inputs)
});
/**
* | output |
* | --- |
* | "{size}, available until {when}" |
*
* @param {Settings_Workspace_Data_UntilInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const settings_workspace_data_until = /** @type {((inputs: Settings_Workspace_Data_UntilInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Workspace_Data_UntilInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.settings_workspace_data_until(inputs)
	if (locale === "cs") return __cs.settings_workspace_data_until(inputs)
	return __en.settings_workspace_data_until(inputs)
});
/**
* | output |
* | --- |
* | "Dark" |
*
* @param {Theme_Option_DarkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const theme_option_dark = /** @type {((inputs?: Theme_Option_DarkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Theme_Option_DarkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.theme_option_dark(inputs)
	if (locale === "cs") return __cs.theme_option_dark(inputs)
	return __en.theme_option_dark(inputs)
});
/**
* | output |
* | --- |
* | "Light" |
*
* @param {Theme_Option_LightInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const theme_option_light = /** @type {((inputs?: Theme_Option_LightInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Theme_Option_LightInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.theme_option_light(inputs)
	if (locale === "cs") return __cs.theme_option_light(inputs)
	return __en.theme_option_light(inputs)
});
/**
* | output |
* | --- |
* | "System" |
*
* @param {Theme_Option_SystemInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const theme_option_system = /** @type {((inputs?: Theme_Option_SystemInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Theme_Option_SystemInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.theme_option_system(inputs)
	if (locale === "cs") return __cs.theme_option_system(inputs)
	return __en.theme_option_system(inputs)
});