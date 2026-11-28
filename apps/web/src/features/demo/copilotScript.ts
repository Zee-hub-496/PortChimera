export interface ScriptedAnswer {
  question: string;
  answer: string;
  note: string;
}

/**
 * Pre-written answers for the guest demo. They are labelled "Demonstration response" wherever they
 * are shown. They never call Gemini and never see user data.
 */
export const COPILOT_SCRIPT: readonly ScriptedAnswer[] = [
  {
    question: 'Why was my shipment flagged?',
    answer:
      'The packing list states a gross weight of 650 kg and the commercial invoice states 500 kg. The difference is 150 kg, which is 23.1% of the larger value. This is a possible inconsistency that needs manual verification.',
    note: 'The finding comes from the fixed cross-check rules. The Copilot only explains it.',
  },
  {
    question: 'Does a port closure affect my route?',
    answer:
      'In the Route tab you can close a port on the sample route. The route search then runs again without that port and shows the change in days, freight and risk. In the real app a closure also needs an official source before it is treated as confirmed.',
    note: 'Routes come from the A* search. The Copilot cannot close ports or change routes.',
  },
  {
    question: 'Can you approve my documents?',
    answer:
      'No. Approving a document is your decision, so I cannot do it. I can explain what was extracted and point to the evidence quote for each value.',
    note: 'In the real app the Copilot is read-only: it cannot approve, edit or delete anything.',
  },
];
