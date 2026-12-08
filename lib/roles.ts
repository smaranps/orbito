export const ROLES = [
    { value: 'General Member', key: 'member', status: 'active',  desc: 'Join clubs, RSVP to events, and keep up with what’s happening.' },
    { value: 'Club Executive', key: 'leader', status: 'pending', desc: 'Run a club, plan events, and manage the students in it.' },
    { value: 'Staff Advisor',  key: 'staff',  status: 'pending', desc: 'Oversee clubs and events across your school, and make decisions for clubs.' },
  ];
  
  export const roleInfo = (label: string) => ROLES.find((r) => r.value === label);