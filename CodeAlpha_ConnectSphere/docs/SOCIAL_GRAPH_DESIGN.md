# Social graph

A follows B is a directed edge (A,B). The reverse edge is independent. Reject self edges before writing. PUT uses a unique pair with upsert. DELETE targets that same pair. Lists page the edge collection before fetching public user summaries and the viewer’s follow state in batches.

Suggestions exclude the viewer and existing outgoing neighbors. Unfollowing removes future Home eligibility immediately after refetch. Earlier follow activity remains as history. Use indexed adjacency queries until high-degree accounts make full outgoing ID sets expensive.
