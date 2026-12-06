import {
  Create,
  NumberInput,
  ReferenceInput,
  SelectInput,
  SimpleForm,
  TextInput,
  required,
} from "react-admin";

import { CHALLENGE_TYPES } from "@/lib/challenge-types";

export const ChallengeCreate = () => {
  return (
    <Create>
      <SimpleForm>
        <TextInput source="question" validate={[required()]} label="Question" />
        <SelectInput
          source="type"
          validate={[required()]}
          choices={CHALLENGE_TYPES.map((type) => ({
            id: type,
            name: type,
          }))}
        />
        <TextInput
          source="explanation"
          label="Explanation (Persian)"
          multiline
          fullWidth
        />
        <ReferenceInput source="lessonId" reference="lessons" />
        <NumberInput source="order" validate={required()} label="Order" />
      </SimpleForm>
    </Create>
  );
};
