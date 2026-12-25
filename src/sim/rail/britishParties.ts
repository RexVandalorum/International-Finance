import { INTEREST, isInterest, onEra } from './era';
import { addParties, registerPartyRecord } from './parties';
import { INTEREST_PARLIAMENT } from './scenarios/britishParliament';

// The House of Commons after the Mania, by the count at each general election.
// The other British scenarios keep the common record, which stops at the
// shares of two parties.

onEra((id) => {
  if (!isInterest(id)) return;
  addParties({
    UL: { name: 'Liberal Unionist', plural: 'Liberal Unionists', color: '#6d5f94', rail: 0.3, aid: 0, reg: 0.1, corp: 0.1, tip: 'Liberals who left Mr. Gladstone over Home Rule for Ireland. Dukes, bankers and Mr. Chamberlain' },
  });
  registerPartyRecord(INTEREST, INTEREST_PARLIAMENT);
});
