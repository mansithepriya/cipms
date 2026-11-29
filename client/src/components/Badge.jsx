import React from 'react';

export function Badge({ children, variant = 'neutral', dot = false }) {
  const variantClass = `badge-${variant}`;
  return (
    <span className={`badge ${variantClass}`}>
      {dot && (
        <span style={{
          width: '6px',
          height: '6px',
          borderRadius: '50%',
          backgroundColor: 'currentColor',
          display: 'inline-block'
        }} />
      )}
      {children}
    </span>
  );
}

export function StatusBadge({ status }) {
  let variant = 'neutral';
  let formatted = status;

  switch (status) {
    case 'Completed':
    case 'completed':
    case 'Approved':
    case 'approved':
      variant = 'success';
      formatted = 'Completed';
      break;
    case 'In Progress':
    case 'in_progress':
      variant = 'accent';
      formatted = 'In Progress';
      break;
    case 'Pending':
    case 'pending':
    case 'Pending Review':
    case 'under_review':
    case 'Upcoming':
      variant = 'primary';
      formatted = status === 'under_review' ? 'Under Review' : (status === 'pending' ? 'Pending' : status);
      break;
    case 'Delayed':
    case 'Revision Required':
    case 'revision_required':
      variant = 'error';
      formatted = status === 'revision_required' ? 'Revision Required' : status;
      break;
    default:
      variant = 'neutral';
  }

  return (
    <span className={`badge badge-${variant}`}>
      <span style={{
        width: '6px',
        height: '6px',
        borderRadius: '50%',
        backgroundColor: 'currentColor',
        display: 'inline-block'
      }} />
      {formatted}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  let variant = 'neutral';
  switch (priority) {
    case 'Critical':
      variant = 'error';
      break;
    case 'High':
      variant = 'warning';
      break;
    case 'Medium':
      variant = 'accent';
      break;
    case 'Low':
      variant = 'neutral';
      break;
    default:
      variant = 'neutral';
  }

  return (
    <span className={`badge badge-${variant}`}>
      <span style={{
        width: '5px',
        height: '5px',
        borderRadius: '50%',
        backgroundColor: 'currentColor',
        display: 'inline-block'
      }} />
      {priority}
    </span>
  );
}

export function RoleBadge({ role }) {
  let label = 'Student';
  let variant = 'primary';

  if (role === 'admin') {
    label = 'Administrator';
    variant = 'error';
  } else if (role === 'faculty') {
    label = 'Faculty Coordinator';
    variant = 'accent';
  } else if (role === 'leader') {
    label = 'Team Leader';
    variant = 'primary';
  }

  return (
    <span className={`badge badge-${variant}`}>
      <span style={{
        width: '6px',
        height: '6px',
        borderRadius: '50%',
        backgroundColor: 'currentColor',
        display: 'inline-block'
      }} />
      {label}
    </span>
  );
}

export default Badge;
