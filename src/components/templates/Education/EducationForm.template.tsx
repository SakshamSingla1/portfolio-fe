import { useCallback } from "react";
import TextField from "../../atoms/TextField/TextField";
import { DEGREE_OPTIONS, MODE, ADMIN_ROUTES } from "../../../utils/constant";
import { isRichTextEmpty, titleModification } from "../../../utils/helper";
import Button from "../../atoms/Button/Button";
import { GradeType, type Education } from "../../../services/useEducationService";
import { InputAdornment } from "@mui/material";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useNavigate } from "react-router-dom";
import RichTextEditor from "../../molecules/RichTextEditor/RichTextEditor";
import AutoCompleteInput from "../../atoms/AutoCompleteInput/AutoCompleteInput";
import { useColors } from "../../../utils/types";
import FormShell from "../Shared/FormShell.template";
import { FormSection, FormActions } from "../Shared/FormSection.template";

const validationSchema = Yup.object().shape({
    institution: Yup.string()
        .required('Institution is required'),
    degree: Yup.string()
        .required('Degree is required'),
    fieldOfStudy: Yup.string()
        .required('Field of study is required'),
    startYear: Yup.number()
        .required('Start year is required')
        .min(1900, 'Invalid year')
        .max(new Date().getFullYear(), 'Invalid year'),
    endYear: Yup.number()
        .required('End year is required')
        .min(Yup.ref('startYear'), 'End year must be after start year')
        .max(new Date().getFullYear() + 5, 'Invalid year'),
    location: Yup.string()
        .required('Location is required'),
    description: Yup.string()
        .test(
            "description-required",
            "Description is required",
            (value) => !isRichTextEmpty(value)
        ),
    gradeType: Yup.string()
        .required('Grade type is required'),
    grade: Yup.string()
        .required('Grade is required'),
});

interface EducationFormProps {
    onSubmit: (values: Education) => void;
    mode: string;
    education?: Education | null;
}

const EducationFormTemplate: React.FC<EducationFormProps> = ({ onSubmit, mode, education }) => {
    const navigate = useNavigate();
    const colors = useColors();

    const onClose = () => navigate(ADMIN_ROUTES.EDUCATION);

    const formik = useFormik<Education>({
        initialValues: {
            institution: education?.institution || '',
            degree: education?.degree || '',
            fieldOfStudy: education?.fieldOfStudy || '',
            startYear: education?.startYear || '',
            endYear: education?.endYear || '',
            location: education?.location || '',
            description: education?.description || '',
            grade: education?.grade?.trim().split(" ")[0] || '',
            gradeType: education?.grade?.trim().split(" ")[1] || '',
        },
        enableReinitialize: true,
        validationSchema: validationSchema,
        onSubmit: async (values, { setSubmitting }) => {
            const payload = {
                ...values,
                description: isRichTextEmpty(values.description) ? "" : values.description,
                grade: values.grade + " " + values.gradeType
            }
            setSubmitting(true);
            if (mode !== MODE.VIEW) {
                await onSubmit(payload);
            } else {
                onClose();
            }
            setSubmitting(false);
        },
    });

    const { setFieldValue } = formik;

    const handleDescriptionChange = useCallback(
        (value: string) => setFieldValue("description", value),
        [setFieldValue]
    );

    return (
        <FormShell
            title={mode === MODE.ADD ? "Add Education" : mode === MODE.EDIT ? "Edit Education" : "View Education"}
            subtitle={mode === MODE.ADD ? "Add your academic achievement to your profile" : mode === MODE.EDIT ? "Update your education information" : "View education details"}
            breadcrumb="Education"
            onBack={onClose}
            onSubmit={mode !== MODE.VIEW ? () => formik.handleSubmit() : undefined}
        >
            <div className="px-3 py-4 sm:p-6 space-y-6 sm:space-y-8">
                <FormSection title="Basic Information" accent={colors.primary500}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <TextField
                            label="Institution"
                            placeholder='Enter institution name'
                            {...formik.getFieldProps("institution")}
                            onChange={(event: any) => {
                                const newValue = titleModification(event.target.value);
                                formik.setFieldValue('institution', newValue);
                            }}
                            required={true}
                            disabled={mode === MODE.VIEW}
                            error={formik.touched.institution && Boolean(formik.errors.institution)}
                            helperText={Boolean(formik.touched.institution && formik.errors.institution) ? formik.errors.institution : ""}
                        />
                        <AutoCompleteInput
                            label="Degree"
                            placeHolder="Search and select a degree"
                            options={DEGREE_OPTIONS}
                            value={DEGREE_OPTIONS.find(option => option.value === formik.values.degree) || null}
                            onSearch={() => { }}
                            onChange={(value: any) => {
                                formik.setFieldValue("degree", value?.value ?? null);
                            }}
                            required={true}
                            error={formik.touched.degree && Boolean(formik.errors.degree)}
                            helperText={Boolean(formik.touched.degree && formik.errors.degree) ? formik.errors.degree : ""}
                            isDisabled={mode === MODE.VIEW}
                        />
                    </div>
                </FormSection>
                <FormSection title="Details" accent={colors.success500}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <TextField
                            label="Field of Study"
                            placeholder='Enter field of study'
                            {...formik.getFieldProps("fieldOfStudy")}
                            onChange={(event: any) => {
                                const newValue = titleModification(event.target.value);
                                formik.setFieldValue('fieldOfStudy', newValue);
                            }}
                            required={true}
                            disabled={mode === MODE.VIEW}
                            error={formik.touched.fieldOfStudy && Boolean(formik.errors.fieldOfStudy)}
                            helperText={Boolean(formik.touched.fieldOfStudy && formik.errors.fieldOfStudy) ? formik.errors.fieldOfStudy : ""}
                        />
                        <TextField
                            label="Location"
                            placeholder='City, Country'
                            {...formik.getFieldProps("location")}
                            onChange={(event: any) => {
                                const newValue = event.target.value;
                                formik.setFieldValue('location', newValue);
                            }}
                            required={true}
                            disabled={mode === MODE.VIEW}
                            error={formik.touched.location && Boolean(formik.errors.location)}
                            helperText={Boolean(formik.touched.location && formik.errors.location) ? formik.errors.location : ""}
                        />
                        <AutoCompleteInput
                            label="Grade Type"
                            placeHolder="Search and select a grade type"
                            options={GradeType}
                            value={GradeType.find(option => option.value === formik.values.gradeType) || null}
                            onSearch={() => { }}
                            onChange={value => {
                                formik.setFieldValue('gradeType', value?.value ?? '');
                            }}
                            required={true}
                            isDisabled={mode === MODE.VIEW}
                            error={formik.touched.gradeType && Boolean(formik.errors.gradeType)}
                            helperText={Boolean(formik.touched.gradeType && formik.errors.gradeType) ? formik.errors.gradeType : ""}
                        />
                        <TextField
                            label="Grade"
                            placeholder='e.g., 8.75 or A+'
                            value={formik.values.grade}
                            onChange={(event: any) => {
                                const newValue = event.target.value;
                                formik.setFieldValue('grade', newValue);
                            }}
                            disabled={mode === MODE.VIEW}
                            InputProps={{
                                endAdornment: formik.values.gradeType && (
                                    <InputAdornment position="end">
                                        {formik.values.gradeType === "Percentage" ? "%" : formik.values.gradeType}
                                    </InputAdornment>
                                )
                            }}
                            required={true}
                            error={formik.touched.grade && Boolean(formik.errors.grade)}
                            helperText={Boolean(formik.touched.grade && formik.errors.grade) ? formik.errors.grade : ""}
                        />
                    </div>
                </FormSection>
                <FormSection title="Timeline" accent={colors.secondary500}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <TextField
                            label="Start Year"
                            placeholder='e.g., 2019'
                            {...formik.getFieldProps("startYear")}
                            inputProps={{ maxLength: 4 }}
                            onChange={(event: any) => {
                                const newValue = event.target.value;
                                formik.setFieldValue('startYear', newValue);
                            }}
                            disabled={mode === MODE.VIEW}
                            required={true}
                            error={formik.touched.startYear && Boolean(formik.errors.startYear)}
                            helperText={Boolean(formik.touched.startYear && formik.errors.startYear) ? formik.errors.startYear : ""}
                        />
                        <TextField
                            label="End Year"
                            placeholder='e.g., 2023'
                            {...formik.getFieldProps("endYear")}
                            inputProps={{ maxLength: 4 }}
                            onChange={(event: any) => {
                                const newValue = event.target.value;
                                formik.setFieldValue('endYear', newValue);
                            }}
                            disabled={mode === MODE.VIEW}
                            required={true}
                            error={formik.touched.endYear && Boolean(formik.errors.endYear)}
                            helperText={Boolean(formik.touched.endYear && formik.errors.endYear) ? formik.errors.endYear : ""}
                        />
                    </div>
                </FormSection>
                <FormSection title="Description" accent={colors.warning500}>
                    <div className="mt-1">
                        <RichTextEditor
                            label="Description"
                            placeholder="Enter Description"
                            value={formik.values.description}
                            onChange={handleDescriptionChange}
                            isEditMode={mode !== MODE.VIEW}
                            required
                        />
                        {Boolean(formik.errors.description && formik.touched.description) && (
                            <div className="mt-2 text-xs"
                                style={{ color: colors.error600 }}>
                                {formik.errors.description}
                            </div>
                        )}
                    </div>
                </FormSection>
                <FormActions>
                    <Button
                        label="Cancel"
                        variant="tertiaryContained"
                        onClick={onClose}
                    />
                    {mode !== MODE.VIEW && (
                        <Button
                            label={mode === MODE.ADD ? "Add" : "Update"}
                            variant="primaryContained"
                            onClick={() => formik.handleSubmit()}
                            disabled={formik.isSubmitting}
                        />
                    )}
                </FormActions>
            </div>
        </FormShell>
    )
}

export default EducationFormTemplate;
