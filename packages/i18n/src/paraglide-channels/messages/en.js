/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Channels_AddInputs */
/** @typedef {{}} Channels_All_NetworksInputs */
/** @typedef {{ time: NonNullable<unknown> }} Channels_Best_Times_WeekdaysInputs */
/** @typedef {{ time: NonNullable<unknown> }} Channels_Best_Times_WeekendInputs */
/** @typedef {{ name: NonNullable<unknown> }} Channels_Brand_OfInputs */
/** @typedef {{}} Channels_Brand_SavedInputs */
/** @typedef {{}} Channels_Chat_Bot_Not_AdminInputs */
/** @typedef {{}} Channels_Chat_HintInputs */
/** @typedef {{}} Channels_Chat_LabelInputs */
/** @typedef {{}} Channels_Chat_No_BotInputs */
/** @typedef {{}} Channels_Chat_Not_A_ChannelInputs */
/** @typedef {{}} Channels_Chat_Not_FoundInputs */
/** @typedef {{}} Channels_Chat_Own_AppsInputs */
/** @typedef {{}} Channels_Chat_PlaceholderInputs */
/** @typedef {{}} Channels_Connect_Bad_UrlInputs */
/** @typedef {{}} Channels_Connect_BodyInputs */
/** @typedef {{ name: NonNullable<unknown> }} Channels_Connect_ButtonInputs */
/** @typedef {{}} Channels_Connect_Check_HandleInputs */
/** @typedef {{}} Channels_Connect_NoneInputs */
/** @typedef {{}} Channels_Connect_Not_Set_UpInputs */
/** @typedef {{}} Channels_Connect_TitleInputs */
/** @typedef {{}} Channels_Connect_UnavailableInputs */
/** @typedef {{}} Channels_ConnectedInputs */
/** @typedef {{ names: NonNullable<unknown> }} Channels_Connected_ListInputs */
/** @typedef {{ name: NonNullable<unknown> }} Channels_Connected_NamedInputs */
/** @typedef {{}} Channels_DisconnectInputs */
/** @typedef {{ name: NonNullable<unknown> }} Channels_Disconnect_BodyInputs */
/** @typedef {{}} Channels_Disconnect_ConfirmInputs */
/** @typedef {{ count: NonNullable<unknown> }} Channels_Disconnect_DataInputs */
/** @typedef {{ name: NonNullable<unknown> }} Channels_DisconnectedInputs */
/** @typedef {{}} Channels_Empty_BodyInputs */
/** @typedef {{}} Channels_Error_App_ConfigInputs */
/** @typedef {{}} Channels_Error_ForbiddenInputs */
/** @typedef {{}} Channels_Error_GenericInputs */
/** @typedef {{}} Channels_Error_No_AccountsInputs */
/** @typedef {{}} Channels_Error_Provider_DeniedInputs */
/** @typedef {{}} Channels_Error_Provider_ErrorInputs */
/** @typedef {{}} Channels_Error_Server_ErrorInputs */
/** @typedef {{}} Channels_Error_Session_MismatchInputs */
/** @typedef {{}} Channels_Error_State_InvalidInputs */
/** @typedef {{ max: NonNullable<unknown> }} Channels_Error_Too_Many_AccountsInputs */
/** @typedef {{ value: NonNullable<unknown> }} Channels_FollowersInputs */
/** @typedef {{ change: NonNullable<unknown> }} Channels_Followers_ChangeInputs */
/** @typedef {{}} Channels_Google_AccessInputs */
/** @typedef {{}} Channels_Google_PrivacyInputs */
/** @typedef {{}} Channels_Groups_EditInputs */
/** @typedef {{ name: NonNullable<unknown> }} Channels_Groups_Edit_OfInputs */
/** @typedef {{ name: NonNullable<unknown> }} Channels_Groups_OfInputs */
/** @typedef {{}} Channels_Handle_LabelInputs */
/** @typedef {{}} Channels_Handle_PlaceholderInputs */
/** @typedef {{}} Channels_Insights_ReconnectInputs */
/** @typedef {{}} Channels_Not_Set_UpInputs */
/** @typedef {{}} Channels_Open_ProfileInputs */
/** @typedef {{}} Channels_Pick_BodyInputs */
/** @typedef {{ count: NonNullable<unknown> }} Channels_Pick_ConfirmInputs */
/** @typedef {{ count: NonNullable<unknown> }} Channels_Pick_ConnectedInputs */
/** @typedef {{}} Channels_Pick_ExpiredInputs */
/** @typedef {{}} Channels_Pick_TitleInputs */
/** @typedef {{}} Channels_QueueInputs */
/** @typedef {{}} Channels_ReadyInputs */
/** @typedef {{}} Channels_ReconnectInputs */
/** @typedef {{}} Channels_Server_InvalidInputs */
/** @typedef {{ name: NonNullable<unknown> }} Channels_Server_LabelInputs */
/** @typedef {{}} Channels_Server_PlaceholderInputs */
/** @typedef {{}} Channels_Server_Rate_LimitedInputs */
/** @typedef {{}} Channels_Server_RejectedInputs */
/** @typedef {{}} Channels_Server_UnreachableInputs */
/** @typedef {{}} Channels_Setup_AskInputs */
/** @typedef {{}} Channels_Setup_Ask_RestInputs */
/** @typedef {{}} Channels_Setup_Check_Own_AppInputs */
/** @typedef {{}} Channels_Setup_DocsInputs */
/** @typedef {{}} Channels_Setup_HereInputs */
/** @typedef {{}} Channels_Setup_Open_GuideInputs */
/** @typedef {{}} Channels_Setup_Own_AppInputs */
/** @typedef {{}} Channels_Shorten_LinksInputs */
/** @typedef {{}} Channels_Shorten_Links_OffInputs */
/** @typedef {{}} Channels_Shorten_Links_OnInputs */
/** @typedef {{}} Channels_SignatureInputs */
/** @typedef {{ name: NonNullable<unknown> }} Channels_Signature_NamedInputs */
/** @typedef {{}} Channels_Signature_NoneInputs */
/** @typedef {{}} Channels_Signature_SavedInputs */
/** @typedef {{}} Channels_SubtitleInputs */
/** @typedef {{}} Channels_TitleInputs */
/** @typedef {{}} Channels_Youtube_TermsInputs */
/** @typedef {{}} Queue_AddInputs */
/** @typedef {{}} Queue_EvergreenInputs */
/** @typedef {{}} Queue_SavedInputs */
/** @typedef {{}} Standing_Row_TitleInputs */
import * as __paraglideRegistry from "../registry.js"


export const channels_add = /** @type {(inputs: Channels_AddInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Add channel`)
};

export const channels_all_networks = /** @type {(inputs: Channels_All_NetworksInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`All networks`)
};

export const channels_best_times_weekdays = /** @type {(inputs: Channels_Best_Times_WeekdaysInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Weekdays at ${i?.time}`)
};

export const channels_best_times_weekend = /** @type {(inputs: Channels_Best_Times_WeekendInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Weekends at ${i?.time}`)
};

export const channels_brand_of = /** @type {(inputs: Channels_Brand_OfInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Brand of ${i?.name}`)
};

export const channels_brand_saved = /** @type {(inputs: Channels_Brand_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Channel moved to another brand`)
};

export const channels_chat_bot_not_admin = /** @type {(inputs: Channels_Chat_Bot_Not_AdminInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your bot isn't an admin of this channel with the right to post messages. Change that in the channel's settings and try again.`)
};

export const channels_chat_hint = /** @type {(inputs: Channels_Chat_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`First make your workspace's bot an admin of the channel with the right to post messages.`)
};

export const channels_chat_label = /** @type {(inputs: Channels_Chat_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Channel username or ID`)
};

export const channels_chat_no_bot = /** @type {(inputs: Channels_Chat_No_BotInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your workspace has no working Telegram bot. An owner or admin can add one in Settings, Own apps.`)
};

export const channels_chat_not_a_channel = /** @type {(inputs: Channels_Chat_Not_A_ChannelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This is a group or a person. Only channels can be added.`)
};

export const channels_chat_not_found = /** @type {(inputs: Channels_Chat_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Telegram can't find this channel. Check the username, or add your bot to the channel first.`)
};

export const channels_chat_own_apps = /** @type {(inputs: Channels_Chat_Own_AppsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Set up the bot`)
};

export const channels_chat_placeholder = /** @type {(inputs: Channels_Chat_PlaceholderInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`@yourchannel`)
};

export const channels_connect_bad_url = /** @type {(inputs: Channels_Connect_Bad_UrlInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The network returned an unsafe sign-in address, so connecting stopped.`)
};

export const channels_connect_body = /** @type {(inputs: Channels_Connect_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You'll sign in on the network, then come back here.`)
};

export const channels_connect_button = /** @type {(inputs: Channels_Connect_ButtonInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Connect ${i?.name}`)
};

export const channels_connect_check_handle = /** @type {(inputs: Channels_Connect_Check_HandleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The network didn't accept this. Check the handle and try again.`)
};

export const channels_connect_none = /** @type {(inputs: Channels_Connect_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No networks are set up on this server yet.`)
};

export const channels_connect_not_set_up = /** @type {(inputs: Channels_Connect_Not_Set_UpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This network isn't set up on this server.`)
};

export const channels_connect_title = /** @type {(inputs: Channels_Connect_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Connect a channel`)
};

export const channels_connect_unavailable = /** @type {(inputs: Channels_Connect_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The network can't be reached right now. Try again later.`)
};

export const channels_connected = /** @type {(inputs: Channels_ConnectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The channel is connected.`)
};

export const channels_connected_list = /** @type {(inputs: Channels_Connected_ListInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Connected: ${i?.names}.`)
};

export const channels_connected_named = /** @type {(inputs: Channels_Connected_NamedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.name} is connected.`)
};

export const channels_disconnect = /** @type {(inputs: Channels_DisconnectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Disconnect`)
};

export const channels_disconnect_body = /** @type {(inputs: Channels_Disconnect_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Disconnect ${i?.name}? Scheduled posts to it won't be published. You can connect it again later.`)
};

export const channels_disconnect_confirm = /** @type {(inputs: Channels_Disconnect_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Disconnect channel`)
};

export const channels_disconnect_data = /** @type {(inputs: Channels_Disconnect_DataInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Kronaut deletes this channel's name and stats within ${i?.count} day after you disconnect it.`);
	return /** @type {LocalizedString} */ (`Kronaut deletes this channel's name and stats within ${i?.count} days after you disconnect it.`)
};

export const channels_disconnected = /** @type {(inputs: Channels_DisconnectedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.name} disconnected.`)
};

export const channels_empty_body = /** @type {(inputs: Channels_Empty_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Add a channel to start publishing.`)
};

export const channels_error_app_config = /** @type {(inputs: Channels_Error_App_ConfigInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This network's app isn't set up correctly. Check it under Settings, in Networks or Own apps, or ask the person who runs this server.`)
};

export const channels_error_forbidden = /** @type {(inputs: Channels_Error_ForbiddenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You can't connect channels in this workspace.`)
};

export const channels_error_generic = /** @type {(inputs: Channels_Error_GenericInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Connecting the channel didn't work. Try again.`)
};

export const channels_error_no_accounts = /** @type {(inputs: Channels_Error_No_AccountsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No account was shared. Connect again and select at least one Page you can post to.`)
};

export const channels_error_provider_denied = /** @type {(inputs: Channels_Error_Provider_DeniedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The connection was cancelled on the network.`)
};

export const channels_error_provider_error = /** @type {(inputs: Channels_Error_Provider_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The network didn't finish the connection. Try again.`)
};

export const channels_error_server_error = /** @type {(inputs: Channels_Error_Server_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The channel couldn't be saved. Try again.`)
};

export const channels_error_session_mismatch = /** @type {(inputs: Channels_Error_Session_MismatchInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The connection finished under a different sign-in. Start again.`)
};

export const channels_error_state_invalid = /** @type {(inputs: Channels_Error_State_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The connection link expired or was already used. Start again.`)
};

export const channels_error_too_many_accounts = /** @type {(inputs: Channels_Error_Too_Many_AccountsInputs) => LocalizedString} */ (i) => {
	const maxPlural = __paraglideRegistry.plural("en", i?.max, {}, true);
	if (maxPlural === "one") return /** @type {LocalizedString} */ (`Too many accounts were shared. Connect again and select at most ${i?.max} account.`);
	return /** @type {LocalizedString} */ (`Too many accounts were shared. Connect again and select at most ${i?.max} accounts.`)
};

export const channels_followers = /** @type {(inputs: Channels_FollowersInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Followers: ${i?.value}`)
};

export const channels_followers_change = /** @type {(inputs: Channels_Followers_ChangeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.change} in 30 days`)
};

export const channels_google_access = /** @type {(inputs: Channels_Google_AccessInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Manage access at Google`)
};

export const channels_google_privacy = /** @type {(inputs: Channels_Google_PrivacyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Google Privacy Policy`)
};

export const channels_groups_edit = /** @type {(inputs: Channels_Groups_EditInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Groups`)
};

export const channels_groups_edit_of = /** @type {(inputs: Channels_Groups_Edit_OfInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Change the groups of ${i?.name}`)
};

export const channels_groups_of = /** @type {(inputs: Channels_Groups_OfInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Groups of ${i?.name}`)
};

export const channels_handle_label = /** @type {(inputs: Channels_Handle_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your handle (optional)`)
};

export const channels_handle_placeholder = /** @type {(inputs: Channels_Handle_PlaceholderInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`yourname.bsky.social`)
};

export const channels_insights_reconnect = /** @type {(inputs: Channels_Insights_ReconnectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Reconnect to add insights`)
};

export const channels_not_set_up = /** @type {(inputs: Channels_Not_Set_UpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Not set up yet`)
};

export const channels_open_profile = /** @type {(inputs: Channels_Open_ProfileInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Open profile`)
};

export const channels_pick_body = /** @type {(inputs: Channels_Pick_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pick the channels Kronaut should post to. You can connect more later.`)
};

export const channels_pick_confirm = /** @type {(inputs: Channels_Pick_ConfirmInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Connect ${i?.count} channel`);
	return /** @type {LocalizedString} */ (`Connect ${i?.count} channels`)
};

export const channels_pick_connected = /** @type {(inputs: Channels_Pick_ConnectedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} channel is connected.`);
	return /** @type {LocalizedString} */ (`${i?.count} channels are connected.`)
};

export const channels_pick_expired = /** @type {(inputs: Channels_Pick_ExpiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This selection expired. Connect again to choose channels.`)
};

export const channels_pick_title = /** @type {(inputs: Channels_Pick_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Choose channels to connect`)
};

export const channels_queue = /** @type {(inputs: Channels_QueueInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Queue`)
};

export const channels_ready = /** @type {(inputs: Channels_ReadyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ready to connect`)
};

export const channels_reconnect = /** @type {(inputs: Channels_ReconnectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Reconnect`)
};

export const channels_server_invalid = /** @type {(inputs: Channels_Server_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Enter a server name like mastodon.social.`)
};

export const channels_server_label = /** @type {(inputs: Channels_Server_LabelInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Your ${i?.name} server`)
};

export const channels_server_placeholder = /** @type {(inputs: Channels_Server_PlaceholderInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`mastodon.social`)
};

export const channels_server_rate_limited = /** @type {(inputs: Channels_Server_Rate_LimitedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Too many servers were set up recently. Try again in an hour.`)
};

export const channels_server_rejected = /** @type {(inputs: Channels_Server_RejectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`That server didn't accept Kronaut. Check the name or try another server.`)
};

export const channels_server_unreachable = /** @type {(inputs: Channels_Server_UnreachableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`That server couldn't be reached. Try again later.`)
};

export const channels_setup_ask = /** @type {(inputs: Channels_Setup_AskInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ask the person who runs this server to set up the network you need.`)
};

export const channels_setup_ask_rest = /** @type {(inputs: Channels_Setup_Ask_RestInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You can set up the networks with a link yourself. For the others, ask the person who runs this server.`)
};

export const channels_setup_check_own_app = /** @type {(inputs: Channels_Setup_Check_Own_AppInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Fix your own app`)
};

export const channels_setup_docs = /** @type {(inputs: Channels_Setup_DocsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Most networks need an app on this server first. If you run the server, follow the guide. If not, ask the person who does.`)
};

export const channels_setup_here = /** @type {(inputs: Channels_Setup_HereInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Most networks need an app on this server first. Select a network to see the steps.`)
};

export const channels_setup_open_guide = /** @type {(inputs: Channels_Setup_Open_GuideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Setup guide`)
};

export const channels_setup_own_app = /** @type {(inputs: Channels_Setup_Own_AppInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Add your own app`)
};

export const channels_shorten_links = /** @type {(inputs: Channels_Shorten_LinksInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Shorten links`)
};

export const channels_shorten_links_off = /** @type {(inputs: Channels_Shorten_Links_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Links on this channel won't be shortened`)
};

export const channels_shorten_links_on = /** @type {(inputs: Channels_Shorten_Links_OnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Links on this channel will be shortened`)
};

export const channels_signature = /** @type {(inputs: Channels_SignatureInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Signature`)
};

export const channels_signature_named = /** @type {(inputs: Channels_Signature_NamedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Signature: ${i?.name}`)
};

export const channels_signature_none = /** @type {(inputs: Channels_Signature_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`None`)
};

export const channels_signature_saved = /** @type {(inputs: Channels_Signature_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Signature saved`)
};

export const channels_subtitle = /** @type {(inputs: Channels_SubtitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The social accounts this workspace publishes to.`)
};

export const channels_title = /** @type {(inputs: Channels_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Channels`)
};

export const channels_youtube_terms = /** @type {(inputs: Channels_Youtube_TermsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`YouTube Terms of Service`)
};

export const queue_add = /** @type {(inputs: Queue_AddInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Add time`)
};

export const queue_evergreen = /** @type {(inputs: Queue_EvergreenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Free slots are filled from evergreen posts 24 h ahead.`)
};

export const queue_saved = /** @type {(inputs: Queue_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Queue saved.`)
};

export const standing_row_title = /** @type {(inputs: Standing_Row_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`API key standing approval`)
};