const SLACK_TOKEN  = "xoxb-317086035153-3963472059443-tYLbtfHQbLjEAX5VwbFXuTvb"
// const SlackClient = WebClient(strSlackToken)

// チャンネルにメッセージを投稿
function send_message(channel_id, message) {
  const url = 'https://slack.com/api/chat.postMessage';

  const payload = {
    channel: channel_id,
    text: message
  };

  const options = {
    method: 'post',
    contentType: 'application/json',
    headers: {
      'Authorization': 'Bearer ' + SLACK_TOKEN 
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true // エラーでもレスポンスを返す
  };

  const response = UrlFetchApp.fetch(url, options);
  const responseText = response.getContentText();
  Logger.log(responseText);

  return JSON.parse(responseText); // JSONとして戻す
}
