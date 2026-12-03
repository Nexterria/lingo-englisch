import {
  Create,
  NumberInput,
  ReferenceInput,
  SelectInput,
  SimpleForm,
  TextInput,
  required,
} from "react-admin";

export const UnitCreate = () => {
  return (
    <Create>
      <SimpleForm>
        <TextInput source="title" validate={[required()]} label="Title" />
        <TextInput
          source="description"
          validate={[required()]}
          label="Description"
        />
        <SelectInput
          source="level"
          validate={[required()]}
          label="Level (CEFR)"
          defaultValue="A1"
          choices={["A1", "A2", "B1", "B2", "C1", "C2"].map((l) => ({
            id: l,
            name: l,
          }))}
        />
        <ReferenceInput source="courseId" reference="courses" />
        <NumberInput source="order" validate={required()} label="Order" />
      </SimpleForm>
    </Create>
  );
};
