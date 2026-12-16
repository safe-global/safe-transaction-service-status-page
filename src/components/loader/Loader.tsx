import { ReactNode } from "react";
import Stack from "@mui/material/Stack";
import CircularProgress from "@mui/material/CircularProgress";

type LoaderProps = {
  isLoading?: boolean;
  loadingText?: ReactNode;
  minHeight?: number;
};

function Loader({ isLoading, loadingText, minHeight }: LoaderProps) {
  if (!isLoading) {
    return null;
  }

  return (
    <Stack
      direction="column"
      spacing={2}
      component="div"
      sx={{ alignItems: "center", justifyContent: "center", minHeight }}
    >
      <CircularProgress />
      <div>{loadingText}</div>
    </Stack>
  );
}

export default Loader;
