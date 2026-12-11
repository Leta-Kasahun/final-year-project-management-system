import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { proposalService } from "../services";
import type {
  ListProposalsParams,
  SubmitProposalInput,
  SubmitReviewInput,
} from "../types";

export const PROPOSAL_QUERY_KEYS = {
  all: ["proposals"] as const,
  lists: () => [...PROPOSAL_QUERY_KEYS.all, "list"] as const,
  list: (params?: ListProposalsParams) => [...PROPOSAL_QUERY_KEYS.lists(), params] as const,
  details: () => [...PROPOSAL_QUERY_KEYS.all, "detail"] as const,
  detail: (id: string) => [...PROPOSAL_QUERY_KEYS.details(), id] as const,
  versions: (id: string) => [...PROPOSAL_QUERY_KEYS.detail(id), "versions"] as const,
  reviews: (id: string) => [...PROPOSAL_QUERY_KEYS.detail(id), "reviews"] as const,
};

export function useProposals(params?: ListProposalsParams) {
  return useQuery({
    queryKey: PROPOSAL_QUERY_KEYS.list(params),
    queryFn: () => proposalService.listProposals(params),
  });
}

export function useProposal(id: string) {
  return useQuery({
    queryKey: PROPOSAL_QUERY_KEYS.detail(id),
    queryFn: () => proposalService.getProposalById(id),
    enabled: Boolean(id),
  });
}

export function useProposalVersions(id: string) {
  return useQuery({
    queryKey: PROPOSAL_QUERY_KEYS.versions(id),
    queryFn: () => proposalService.getProposalVersions(id),
    enabled: Boolean(id),
  });
}

export function useProposalReviews(id: string) {
  return useQuery({
    queryKey: PROPOSAL_QUERY_KEYS.reviews(id),
    queryFn: () => proposalService.getProposalReviews(id),
    enabled: Boolean(id),
  });
}

export function useSubmitProposal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: SubmitProposalInput) => proposalService.submitProposal(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PROPOSAL_QUERY_KEYS.lists() });
    },
  });
}

export function useSubmitRevision() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ proposalId, document }: { proposalId: string; document: File }) =>
      proposalService.submitRevision(proposalId, document),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: PROPOSAL_QUERY_KEYS.detail(variables.proposalId) });
      queryClient.invalidateQueries({ queryKey: PROPOSAL_QUERY_KEYS.versions(variables.proposalId) });
    },
  });
}

export function useSubmitReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ proposalId, input }: { proposalId: string; input: SubmitReviewInput }) =>
      proposalService.submitReview(proposalId, input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: PROPOSAL_QUERY_KEYS.detail(variables.proposalId) });
      queryClient.invalidateQueries({ queryKey: PROPOSAL_QUERY_KEYS.reviews(variables.proposalId) });
      queryClient.invalidateQueries({ queryKey: PROPOSAL_QUERY_KEYS.lists() });
    },
  });
}
