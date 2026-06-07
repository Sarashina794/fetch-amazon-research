type SendSlackNotificationArgs = {
  message: string;
};

export const sendSlackNotification = async ({
  message,
}: SendSlackNotificationArgs): Promise<void> => {
  const webhookUrl = process.env.SLACK_WEBHOOK_URL;
  if (!webhookUrl) {
    throw new Error("SLACK_WEBHOOK_URL is not configured");
  }

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      blocks: [
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: message,
          },
        },
      ],
      text: message,
    }),
  });

  if (!response.ok) {
    throw new Error(`Slack notification failed with status ${response.status}`);
  }
};
