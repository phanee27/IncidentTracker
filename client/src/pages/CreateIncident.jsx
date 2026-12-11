import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import IncidentForm from '../components/IncidentForm';
import useToast from '../hooks/useToast';
import { createIncident } from '../services/incidentService';
import { getErrorMessage } from '../utils/formatters';

const CREATE_FIELDS = ['title', 'description', 'category', 'priority'];

export default function CreateIncident() {
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const handleSubmit = async (data) => {
    setSubmitting(true);
    try {
      const incident = await createIncident(data);
      toast.success('Incident reported successfully');
      navigate(`/incidents/${incident._id}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Report an Incident"
        description="Describe the issue so the support team can help. New incidents start with the status Open."
      />
      <IncidentForm
        editableFields={CREATE_FIELDS}
        currentStatus="Open"
        submitLabel="Submit incident"
        submitting={submitting}
        onSubmit={handleSubmit}
        onCancel={() => navigate(-1)}
      />
    </div>
  );
}
