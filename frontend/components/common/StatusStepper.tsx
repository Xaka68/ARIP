import React from "react";
import { SubmissionStatus } from "../../types";
import {
  CheckCircleIcon,
  XCircleIcon,
  QuestionMarkCircleIcon,
  EllipsisHorizontalCircleIcon,
} from "./Icons";

interface StatusStepperProps {
  status: SubmissionStatus;
  bare?: boolean;
  variant?: "student" | "staff";
  finalized?: boolean;
}

const StatusStepper: React.FC<StatusStepperProps> = ({
  status,
  bare,
  variant = "student",
  finalized = false,
}) => {
  const steps =
    variant === "student"
      ? ["Submitted", "In Review", "Result"]
      : ["In Review", "Result", "Finalized"];
  const isDecision =
    status === SubmissionStatus.ACCEPTED ||
    status === SubmissionStatus.REJECTED;
  const revealDecision = variant === "staff" || (finalized && isDecision);
  const displayStatus =
    !revealDecision && isDecision ? SubmissionStatus.IN_REVIEW : status;

  const getStepStatus = (stepIndex: number) => {
    const studentStatusIndexMap = {
      [SubmissionStatus.SUBMITTED]: 0,
      [SubmissionStatus.IN_REVIEW]: 1,
      [SubmissionStatus.NEEDS_INFO]: 1,
      [SubmissionStatus.ACCEPTED]: 2,
      [SubmissionStatus.REJECTED]: 2,
    };
    const staffStatusIndexMap = {
      [SubmissionStatus.SUBMITTED]: -1,
      [SubmissionStatus.IN_REVIEW]: 0,
      [SubmissionStatus.NEEDS_INFO]: 0,
      [SubmissionStatus.ACCEPTED]: 1,
      [SubmissionStatus.REJECTED]: 1,
    };
    const currentStatusIndex =
      variant === "student"
        ? studentStatusIndexMap[displayStatus]
        : isDecision && finalized
          ? 2
          : staffStatusIndexMap[status];

    if (stepIndex < currentStatusIndex) return "completed";
    if (stepIndex === currentStatusIndex) return "current";
    return "upcoming";
  };

  const Step = ({
    stepName,
    stepIndex,
  }: {
    stepName: string;
    stepIndex: number;
  }) => {
    const stepStatus = getStepStatus(stepIndex);

    let icon = null;
    let textColor = "text-gray-500 dark:text-gray-400";

    if (stepStatus === "completed") {
      icon = (
        <CheckCircleIcon className="w-8 h-8 text-blue-600 dark:text-blue-500" />
      );
      textColor = "text-blue-600 dark:text-blue-500 font-semibold";
    } else if (stepStatus === "current") {
      textColor = "font-semibold";
      if (stepName === "Finalized") {
        icon = (
          <CheckCircleIcon className="w-8 h-8 text-blue-600 dark:text-blue-500" />
        );
        textColor = "text-blue-600 dark:text-blue-500";
      } else {
        switch (displayStatus) {
          case SubmissionStatus.SUBMITTED:
            icon = (
              <CheckCircleIcon className="w-8 h-8 text-blue-600 dark:text-blue-500" />
            );
            textColor = "text-blue-600 dark:text-blue-500";
            break;
          case SubmissionStatus.IN_REVIEW:
            icon = (
              <EllipsisHorizontalCircleIcon className="w-8 h-8 text-blue-600 dark:text-blue-500 animate-pulse" />
            );
            textColor = "text-blue-600 dark:text-blue-500";
            break;
          case SubmissionStatus.NEEDS_INFO:
            icon = (
              <QuestionMarkCircleIcon className="w-8 h-8 text-yellow-500" />
            );
            textColor = "text-yellow-500";
            break;
          case SubmissionStatus.ACCEPTED:
            icon = <CheckCircleIcon className="w-8 h-8 text-green-500" />;
            textColor = "text-green-500";
            break;
          case SubmissionStatus.REJECTED:
            icon = <XCircleIcon className="w-8 h-8 text-red-500" />;
            textColor = "text-red-500";
            break;
        }
      }
    } else {
      // upcoming
      icon = (
        <div className="w-8 h-8 flex items-center justify-center">
          <div className="w-4 h-4 bg-gray-300 dark:bg-gray-600 rounded-full"></div>
        </div>
      );
    }

    let label = stepName;
    if (stepName === "Result") {
      if (isDecision && revealDecision) {
        label = status === SubmissionStatus.ACCEPTED ? "Accepted" : "Rejected";
      }
    } else if (
      stepName === "In Review" &&
      displayStatus === SubmissionStatus.NEEDS_INFO
    ) {
      label = "Needs Info";
    }

    return (
      <div className="flex flex-col items-center text-center w-13 flex-shrink-0">
        {icon}
        <p className={`text-xs mt-1 ${textColor}`}>{label}</p>
      </div>
    );
  };

  const Connector = ({ stepIndex }: { stepIndex: number }) => {
    const stepStatus = getStepStatus(stepIndex + 1);
    const connectorColor =
      stepStatus === "upcoming"
        ? "bg-gray-300 dark:bg-gray-600"
        : "bg-blue-600 dark:bg-blue-500";
    return (
      <div
        className={`flex-1 min-w-[20px] h-1 rounded-full ${connectorColor} transition-colors duration-500`}
      ></div>
    );
  };

  return (
    <div
      className={`w-full flex items-start justify-center ${
        bare ? "" : "p-4 bg-gray-100 dark:bg-gray-900/50 rounded-lg"
      }`}
    >
      <div className="flex items-center justify-center w-full max-w-[420px]">
        <Step stepName={steps[0]} stepIndex={0} />
        <Connector stepIndex={0} />
        <Step stepName={steps[1]} stepIndex={1} />
        <Connector stepIndex={1} />
        <Step stepName={steps[2]} stepIndex={2} />
      </div>
    </div>
  );
};

export default StatusStepper;
