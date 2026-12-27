// Where the trainer's quotations come from. Every page here was opened and read on December 21, 2026, and ca-pmf and red-team on December 27, 2026.
// tests/check-trainer.mjs compares each quotation in lessons.js and terms.js with the saved text of its source.
//
//   by     who is speaking (shown under the quotation)
//   name   the title, for the list of sources
//   pdf    the link can open at a page (#page=12)
//   file   what kind of file opens, if it isn't a web page or a PDF
//   part   what was read, when it wasn't the whole thing

const CA = 'https://www.capmf.cdt.ca.gov/files/CA-PMF_';
const UK = 'https://www.gov.uk/service-manual/agile-delivery/';

export const SOURCES = {
  // Planning and schedules
  nasa: { by: 'NASA', name: 'Schedule Management Handbook, revision 2', year: 2024, pdf: true, group: 'Planning and schedules',
    url: 'https://www.nasa.gov/wp-content/uploads/2024/09/schedule-management-handbook-20240315-update.pdf',
    note: 'In its quotations, “P/p” means the program or project, “P/S” the person who keeps the schedule and “IMS” the master schedule. It’s a big file (27 MB).' },
  wbs: { by: 'NASA', name: 'Work Breakdown Structure (WBS) Handbook', year: 2021, group: 'Planning and schedules',
    url: 'https://ntrs.nasa.gov/citations/20210023927' },
  doe: { by: 'U.S. Department of Energy', name: 'Schedule Health Metrics', year: 2014, pdf: true, group: 'Planning and schedules',
    url: 'https://www.energy.gov/sites/default/files/2015/12/f27/Snippet_3.2.pdf' },
  indot: { by: 'Indiana Department of Transportation', name: 'Advanced Project Management workbook', year: 2005, pdf: true, group: 'Planning and schedules',
    url: 'https://www.in.gov/dot/div/legal/rfp/Advanced%20Project%20Management/Advanced%20Project%20Management%20workbook.pdf' },
  indot23: { by: 'Indiana Department of Transportation', name: 'Critical path method schedule, contract rules 108-C-215', year: 2023, pdf: true, group: 'Planning and schedules',
    url: 'https://www.in.gov/dot/div/contracts/standards/rsp/sep25/100/108-C-215%20230901.pdf' },
  apm: { by: 'Association for Project Management (UK)', name: 'APM glossary of project management terms', year: null, group: 'Planning and schedules',
    url: 'https://www.apm.org.uk/resources/glossary/' },
  pmp: { by: 'Project Management Institute', name: 'PMP exam content outline, July 2026', year: 2026, pdf: true, group: 'Planning and schedules',
    url: 'https://www.pmi.org/-/media/pmi/documents/public/pdf/certifications/new-pmp-examination-content-outline-2026.pdf' },
  onet: { by: 'U.S. Department of Labor (O*NET)', name: 'Project Management Specialists', year: 2026, licence: 'CC BY 4.0', group: 'Planning and schedules',
    url: 'https://www.onetonline.org/link/summary/13-1082.00' },

  'red-team': { by: 'UK Ministry of Defence', name: 'Red Teaming Handbook, 3rd edition', year: 2021, pdf: true, group: 'Planning and schedules',
    url: 'https://assets.publishing.service.gov.uk/media/61702155e90e07197867eb93/20210625-Red_Teaming_Handbook.pdf' },

  // The paperwork: California's free project templates, and its guide to them
  'ca-pmf': { by: 'California Department of Technology', name: 'Project Management Framework', year: null, pdf: true, group: 'Everyday paperwork',
    url: 'https://www.capmf.cdt.ca.gov/pdf/CA-PMF.pdf' },
  'ca-charter': { by: 'California Department of Technology', name: 'Project Charter mini, with instructions', year: null, file: 'Word file', group: 'Everyday paperwork',
    url: CA + 'Initiating_Templates_with_Instructions/Project_Charter_Mini_Template_with_Instructions.docx' },
  'ca-stake': { by: 'California Department of Technology', name: 'Stakeholder Register, with instructions', year: null, file: 'Word file', group: 'Everyday paperwork',
    url: CA + 'Initiating_Templates_with_Instructions/Stakeholder_Register_Template_with_Instructions.docx' },
  'ca-raci': { by: 'California Department of Technology', name: 'RACI Matrix mini, with instructions', year: null, file: 'Excel file', group: 'Everyday paperwork',
    url: CA + 'Initiating_Templates_with_Instructions/RACI_Matrix_Mini_Template_with_Instructions.xlsx' },
  'ca-wbs': { by: 'California Department of Technology', name: 'Work Breakdown Structure, with instructions', year: null, file: 'Word file', group: 'Everyday paperwork',
    url: CA + 'Planning_Templates_with_Instructions/WBS_Template_with_Instructions.docx' },
  'ca-schedule': { by: 'California Department of Technology', name: 'Schedule Management Plan, with instructions', year: null, file: 'Word file', group: 'Everyday paperwork',
    url: CA + 'Planning_Templates_with_Instructions/Schedule_Management_Plan_Template_with_Instructions.docx' },
  'ca-risk': { by: 'California Department of Technology', name: 'Risk Register, with instructions', year: null, file: 'Excel file', group: 'Everyday paperwork',
    url: CA + 'Planning_Templates_with_Instructions/Risk_Register_Template_with_Instructions.xlsx' },
  'ca-issue': { by: 'California Department of Technology', name: 'Issue Log, with instructions', year: null, file: 'Excel file', group: 'Everyday paperwork',
    url: CA + 'Planning_Templates_with_Instructions/Issue_Log_Template_with_Instructions.xlsx' },
  'ca-change': { by: 'California Department of Technology', name: 'Change Request Log, with instructions', year: null, file: 'Excel file', group: 'Everyday paperwork',
    url: CA + 'Planning_Templates_with_Instructions/Change_Request_Log_Template_with_Instructions.xlsx' },
  'ca-minutes': { by: 'California Department of Technology', name: 'Meeting Agenda and Minutes, with instructions', year: null, file: 'Word file', group: 'Everyday paperwork',
    url: CA + 'Planning_Templates_with_Instructions/Meeting_Agenda_and_Minutes_Template_with_Instructions.docx' },
  'ca-lessons': { by: 'California Department of Technology', name: 'Lessons Learned, with instructions', year: null, file: 'Word file', group: 'Everyday paperwork',
    url: CA + 'Closing_Templates_with_Instructions/Lessons_Learned_Template_with_Instructions.docx' },

  // Scrum, Kanban and agile
  scrum: { by: 'The Scrum Guide', name: 'The Scrum Guide, by Ken Schwaber and Jeff Sutherland', year: 2020, group: 'Scrum, Kanban and agile',
    url: 'https://scrumguides.org/scrum-guide.html', licence: 'CC BY-SA 4.0' },
  kanban: { by: 'The Kanban Guide', name: 'The Kanban Guide, by John Coleman and Daniel Vacanti', year: 2025, group: 'Scrum, Kanban and agile',
    url: 'https://kanbanguides.org/the-kanban-guide/2025.5/', licence: 'CC BY-SA 4.0' },
  agile: { by: 'The Agile Manifesto', name: 'Principles behind the Agile Manifesto', year: null, group: 'Scrum, Kanban and agile',
    url: 'https://agilemanifesto.org/principles.html' },
  'gov-methods': { by: 'UK government', name: 'Agile methods: an introduction', year: 2016, group: 'Scrum, Kanban and agile', url: UK + 'agile-methodologies', licence: 'Open Government Licence v3.0' },
  'gov-plan': { by: 'UK government', name: 'Planning in agile', year: 2026, group: 'Scrum, Kanban and agile', url: UK + 'planning-agile', licence: 'Open Government Licence v3.0' },
  'gov-stories': { by: 'UK government', name: 'Writing user stories', year: 2016, group: 'Scrum, Kanban and agile', url: UK + 'writing-user-stories', licence: 'Open Government Licence v3.0' },
  'gov-priorities': { by: 'UK government', name: 'Deciding on priorities', year: 2018, group: 'Scrum, Kanban and agile', url: UK + 'deciding-on-priorities', licence: 'Open Government Licence v3.0' },
  'gov-tools': { by: 'UK government', name: 'Agile tools and techniques', year: 2026, group: 'Scrum, Kanban and agile', url: UK + 'agile-tools-techniques', licence: 'Open Government Licence v3.0' },
  'gov-report': { by: 'UK government', name: 'Measuring and reporting progress', year: 2016, group: 'Scrum, Kanban and agile', url: UK + 'measuring-reporting-progress', licence: 'Open Government Licence v3.0' },
  'gov-wall': { by: 'UK government', name: 'Set up a physical team wall', year: 2026, group: 'Scrum, Kanban and agile', url: UK + 'team-wall', licence: 'Open Government Licence v3.0' },
  'gov-contract': { by: 'UK government', name: 'Contracting for Agile, guidance note', year: 2023, group: 'Scrum, Kanban and agile', licence: 'Open Government Licence v3.0',
    url: 'https://www.gov.uk/government/publications/the-digital-data-and-technology-playbook/contracting-for-agile-guidance-note-html' },
  'apm-agile': { by: 'Association for Project Management (UK)', name: 'Agile project management glossary', year: null, group: 'Scrum, Kanban and agile',
    url: 'https://www.apm.org.uk/resources/find-a-resource/agile-project-management/glossary/' },

  // Studies. Where it says “the study’s own summary,” only the abstract was read, not the whole paper.
  buehler: { by: 'Buehler, Griffin and Ross', name: 'Exploring the “planning fallacy”: Why people underestimate their task completion times', year: 1994, part: 'the study’s own summary', group: 'Studies',
    url: 'https://doi.org/10.1037/0022-3514.67.3.366' },
  wiese: { by: 'Wiese, Buehler and Griffin', name: 'Backward planning: Effects of planning direction on predictions of task completion time', year: 2016, part: 'the study’s own summary', group: 'Studies',
    url: 'https://doi.org/10.1017/s1930297500007269' },
  harkin: { by: 'Harkin and others', name: 'Does monitoring goal progress promote goal attainment? A meta-analysis of the experimental evidence', year: 2016, part: 'the study’s own summary', group: 'Studies',
    url: 'https://doi.org/10.1037/bul0000025' },
  sheeran: { by: 'Sheeran, Listrom and Gollwitzer', name: 'The when and how of planning: Meta-analysis of the scope and components of implementation intentions in 642 tests', year: 2024, part: 'the study’s own summary', group: 'Studies',
    url: 'https://doi.org/10.1080/10463283.2024.2334563' },
  sjoberg: { by: 'Dag I. K. Sjøberg', name: 'An empirical study of WIP in kanban teams', year: 2018, part: 'the study’s own summary', group: 'Studies',
    url: 'https://doi.org/10.1145/3239235.3239238' },
  aiplans: { by: 'Zhang, Yin, Zhou and Zhang', name: 'Robust Asynchronous Planning via Auto-Formalization', year: 2026, group: 'Studies',
    url: 'https://arxiv.org/html/2606.00981v2', note: 'A preprint, October 2026 version. It tested how well AI models plan when some steps can overlap.' },
  dunlosky: { by: 'Dunlosky and others', name: 'Improving Students’ Learning With Effective Learning Techniques: Promising Directions From Cognitive and Educational Psychology', year: 2013, part: 'the study’s own summary', group: 'Studies',
    url: 'https://doi.org/10.1177/1529100612453266' },
  roediger: { by: 'Roediger and Karpicke', name: 'Test-Enhanced Learning: Taking Memory Tests Improves Long-Term Retention', year: 2006, part: 'the study’s own summary', group: 'Studies',
    url: 'https://doi.org/10.1111/j.1467-9280.2006.01693.x' },
};

export const GROUPS = ['Planning and schedules', 'Everyday paperwork', 'Scrum, Kanban and agile', 'Studies'];

// The link that opens a quotation's own page, and the line under it: "NASA, 2024, PDF page 96".
export function sourceLink(quote) {
  const s = SOURCES[quote.from];
  return s.pdf && quote.page ? `${s.url}#page=${quote.page}` : s.url;
}
export function sourceLine(quote) {
  const s = SOURCES[quote.from];
  const where = quote.page ? (s.pdf ? `PDF page ${quote.page}` : `page ${quote.page}`) : s.file ? `opens a ${s.file}` : '';
  return [s.by, s.year, where].filter(Boolean).join(', ');
}
