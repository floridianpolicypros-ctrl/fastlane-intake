import { BBRC } from "./config.js";

// Same text for every rating: alerts are never tied to stars.
export function inviteSms(firstName) {
  return (
    `Hi ${firstName}, this is Bail Bond Release Center (561-833-4388). ` +
    `You can sign up for free text and email alerts about release status and court updates here: ` +
    `${BBRC.optInUrl} . Reply STOP to opt out.`
  );
}

export function releaseSms(defendantName) {
  return (
    `Bail Bond Release Center: ${defendantName} has been RELEASED from custody. ` +
    `Please complete bond paperwork within 48 hours at ${BBRC.office} (${BBRC.phone}) ` +
    `or online at ${BBRC.indemnitorUrl} . Reply STOP to opt out.`
  );
}

// Email body has no links (Carlos's standing rule for emails).
export function releaseEmail(subscriberName, defendantName) {
  return {
    subject: `Release confirmation: ${defendantName}`,
    text:
      `Hello ${subscriberName},\n\n` +
      `This confirms that ${defendantName} has been released from custody.\n\n` +
      `Please complete the bond paperwork within 48 hours. Visit us at ${BBRC.office} ` +
      `or call ${BBRC.phone}.\n\n` +
      `Bail Bond Release Center of the Palm Beaches, Inc.\n24 Hour Bail Bonds Near Me\n` +
      `FL Bail License ${BBRC.license}\n${BBRC.phone}`,
  };
}

export function carlosExceptionSms(kind, detail) {
  return `BBRC bot exception [${kind}]: ${detail}`;
}
